// Shared by the integration tests: throwaway projects, real Jest runs and a strict report reader.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const reporter = path.resolve(__dirname, '../lib/index.js');
const jestBin = require.resolve('jest/bin/jest');
const projects = [];

/** Writes `files` into a new temporary directory and returns it. */
function createProject(files) {
  // `native` expands Windows short names (RUNNER~1), which would otherwise not match the paths Jest reports.
  const directory = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'sonar-it-')));
  projects.push(directory);
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(directory, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
  }
  return directory;
}

const removeProjects = () => projects.splice(0).forEach((directory) => fs.rmSync(directory, { recursive: true, force: true }));

function runJest(directory, args = [], env = {}) {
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

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"' };
const XML_CHARS = /^[\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]*$/u;

function decode(value) {
  assert.doesNotMatch(value, /&(?!(?:amp|lt|gt|quot|#\d+);)/, 'unescaped "&"');
  return value.replace(/&(?:#(\d+)|(\w+));/g, (_, code, name) => {
    if (!code) return ENTITIES[name];
    const character = String.fromCodePoint(Number(code));
    assert.match(character, XML_CHARS, 'character reference outside XML 1.0');
    return character;
  });
}

/** Parses the XML subset the report uses and throws on anything that is not well formed. */
function parseXml(xml) {
  assert.match(xml, XML_CHARS, 'character XML 1.0 forbids');
  // Split into tags and text first, then judge each tag, so no spelling of a tag slips between the two.
  const token = /<([^<>]*)>|([^<]+)/y;
  const root = { children: [], text: '' };
  const stack = [root];
  while (token.lastIndex < xml.length) {
    const at = token.lastIndex;
    const match = token.exec(xml);
    assert.ok(match, `malformed XML at ${at}: ${xml.slice(at, at + 60)}`);
    const [, tag, text] = match;
    if (text !== undefined) {
      stack.at(-1).text += decode(text);
    } else if (tag.startsWith('/')) {
      assert.equal(tag.slice(1).trimEnd(), stack.pop().name, 'mismatched closing tag');
    } else {
      const opening = /^([A-Za-z]+)((?: [a-z]+="[^"]*")*)(\/?)$/.exec(tag);
      assert.ok(opening, `malformed tag <${tag}>`);
      const [, name, attributes, selfClosing] = opening;
      const pairs = [...attributes.matchAll(/ ([a-z]+)="([^"]*)"/g)].map(([, key, value]) => [key, decode(value)]);
      const element = { name, attributes: Object.fromEntries(pairs), children: [], text: '' };
      stack.at(-1).children.push(element);
      if (!selfClosing) stack.push(element);
    }
  }
  assert.equal(stack.length, 1, 'unclosed element');
  assert.equal(root.children.length, 1, 'expected one root element');
  return root.children[0];
}

/** Applies the rules of SonarQube's GenericTestExecutionReportParser and returns the files and cases. */
function readReport(file) {
  const root = parseXml(fs.readFileSync(file, 'utf8'));
  assert.equal(root.name, 'testExecutions');
  assert.equal(root.attributes.version, '1');
  return root.children.map((element) => {
    assert.equal(element.name, 'file');
    assert.ok(element.attributes.path, 'file without a path');
    const cases = element.children.map((testCase) => {
      assert.equal(testCase.name, 'testCase');
      assert.ok(testCase.attributes.name, 'testCase without a name');
      assert.match(testCase.attributes.duration, /^\d+$/, 'duration must be whole milliseconds');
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
const statuses = (report) => Object.fromEntries(report.flatMap((file) => file.cases.map((c) => [c.name, c.status])));

module.exports = { reporter, createProject, removeProjects, runJest, readReport, parseXml, statuses };
