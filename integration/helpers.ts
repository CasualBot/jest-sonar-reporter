// Shared by the integration tests: throwaway projects that consume the packed package the way a user's
// project does, real Jest runs and a strict report reader.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');
export const PACKAGE = '@casualbot/jest-sonar-reporter';
const jestBin = createRequire(import.meta.url).resolve('jest/bin/jest');
const projects: string[] = [];

interface Element {
  name: string;
  attributes: Record<string, string>;
  children: Element[];
  text: string;
}

export interface Case {
  name: string;
  status: string;
  message: string | undefined;
  text: string | undefined;
}

export interface ReportFile {
  path: string;
  cases: Case[];
}

const temporaryDirectory = (): string => {
  // `native` expands Windows short names (RUNNER~1), which would otherwise not match the paths Jest reports.
  const directory = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'sonar-it-')));
  projects.push(directory);
  return directory;
};

/** npm sets `npm_execpath` for its scripts; running it through Node also works on Windows. */
function npm(args: string[], cwd: string): string {
  const run = spawnSync(process.execPath, [process.env['npm_execpath']!, ...args], { cwd, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout;
}

let installed: { directory: string; files: string[] } | undefined;

/** Packs this repository and installs the tarball, once per test file. */
export function installPackage(): { directory: string; files: string[] } {
  if (!installed) {
    const consumer = temporaryDirectory();
    fs.writeFileSync(path.join(consumer, 'package.json'), '{}');
    const [packed] = JSON.parse(npm(['pack', '--json', '--ignore-scripts', `--pack-destination=${consumer}`], root)) as [
      { filename: string; files: { path: string }[] },
    ];
    // The package has no dependencies, so this needs no network. Jest comes from this repository.
    npm(['install', '--offline', '--legacy-peer-deps', '--no-audit', '--no-fund', path.join(consumer, packed.filename)], consumer);
    installed = { directory: path.join(consumer, 'node_modules', PACKAGE), files: packed.files.map((file) => file.path) };
  }
  return installed;
}

/** Writes `files` into a new project that has the package installed, and returns its directory. */
export function createProject(files: Record<string, string | object>): string {
  const directory = temporaryDirectory();
  const link = path.join(directory, 'node_modules', PACKAGE);
  fs.mkdirSync(path.dirname(link), { recursive: true });
  // A junction needs no elevated rights on Windows; the type is ignored elsewhere.
  fs.symlinkSync(installPackage().directory, link, 'junction');
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(directory, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
  }
  return directory;
}

export const removeProjects = (): void =>
  projects.splice(0).forEach((directory) => fs.rmSync(directory, { recursive: true, force: true }));

export function runJest(directory: string, args: string[] = [], env: Record<string, string> = {}) {
  // The outer run's own settings must not leak into the project under test.
  const inherited = Object.entries(process.env).filter(([key]) => !/^JEST_/.test(key));
  const run = spawnSync(process.execPath, [jestBin, '--ci', ...args], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...Object.fromEntries(inherited), ...env },
    timeout: 60_000,
  });
  return { status: run.status, output: `${run.stdout}${run.stderr}` };
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"' };
const XML_CHARS = /^[\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]*$/u;

function decode(value: string): string {
  assert.doesNotMatch(value, /&(?!(?:amp|lt|gt|quot|#\d+);)/, 'unescaped "&"');
  return value.replace(/&(?:#(\d+)|(\w+));/g, (_, code: string | undefined, name: string) => {
    if (!code) return ENTITIES[name]!;
    const character = String.fromCodePoint(Number(code));
    assert.match(character, XML_CHARS, 'character reference outside XML 1.0');
    return character;
  });
}

/** Parses the XML subset the report uses and throws on anything that is not well formed. */
export function parseXml(xml: string): Element {
  assert.match(xml, XML_CHARS, 'character XML 1.0 forbids');
  // Split into tags and text first, then judge each tag, so no spelling of a tag slips between the two.
  const token = /<([^<>]*)>|([^<]+)/y;
  const document: Element = { name: '', attributes: {}, children: [], text: '' };
  const stack = [document];
  while (token.lastIndex < xml.length) {
    const at = token.lastIndex;
    const match = token.exec(xml);
    assert.ok(match, `malformed XML at ${at}: ${xml.slice(at, at + 60)}`);
    const [, tag, text] = match;
    if (text !== undefined) {
      stack.at(-1)!.text += decode(text);
    } else if (tag!.startsWith('/')) {
      assert.equal(tag!.slice(1).trimEnd(), stack.pop()?.name, 'mismatched closing tag');
    } else {
      const opening = /^([A-Za-z]+)((?: [a-z]+="[^"]*")*)(\/?)$/.exec(tag!);
      assert.ok(opening, `malformed tag <${tag}>`);
      const [, name = '', attributes = '', selfClosing] = opening;
      const pairs = [...attributes.matchAll(/ ([a-z]+)="([^"]*)"/g)].map(([, key = '', value = '']) => [key, decode(value)] as const);
      const element: Element = { name, attributes: Object.fromEntries(pairs), children: [], text: '' };
      stack.at(-1)!.children.push(element);
      if (!selfClosing) stack.push(element);
    }
  }
  assert.equal(stack.length, 1, 'unclosed element');
  assert.equal(document.children.length, 1, 'expected one root element');
  return document.children[0]!;
}

/** Applies the rules of SonarQube's GenericTestExecutionReportParser and returns the files and cases. */
export function readReport(file: string): ReportFile[] {
  const root = parseXml(fs.readFileSync(file, 'utf8'));
  assert.equal(root.name, 'testExecutions');
  assert.equal(root.attributes.version, '1');
  return root.children.map((element) => {
    assert.equal(element.name, 'file');
    assert.ok(element.attributes.path, 'file without a path');
    const cases = element.children.map((testCase) => {
      assert.equal(testCase.name, 'testCase');
      assert.ok(testCase.attributes.name, 'testCase without a name');
      assert.match(testCase.attributes.duration ?? '', /^\d+$/, 'duration must be whole milliseconds');
      assert.ok(testCase.children.length <= 1, 'SonarQube reads only one status');
      const [status] = testCase.children;
      if (status) {
        assert.match(status.name, /^(skipped|failure|error)$/);
        assert.ok(status.attributes.message !== undefined, `<${status.name}> without a message`);
      }
      return {
        name: testCase.attributes.name,
        status: status?.name ?? 'passed',
        message: status?.attributes.message,
        text: status?.text,
      };
    });
    return { path: element.attributes.path, cases };
  });
}

/** `name -> status` for every case in the report. */
export const statuses = (report: ReportFile[]): Record<string, string> => Object.fromEntries(report.flatMap((file) => file.cases.map((c) => [c.name, c.status])));
