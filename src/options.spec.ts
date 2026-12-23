import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it, jest } from '@jest/globals';
import { resolveOptions, resolveOutputPath, type Options } from './options.ts';

const originalEnv = process.env;
const readme = readFileSync(path.resolve('README.md'), 'utf8');
let directory: string;

const writePackageJson = (content: string) => writeFileSync(path.join(directory, 'package.json'), content);
const runIn = (cwd: string) => jest.spyOn(process, 'cwd').mockReturnValue(cwd);

beforeEach(() => {
  directory = mkdtempSync(path.join(os.tmpdir(), 'sonar-options-'));
  writePackageJson('{}');
  runIn(directory);
  process.env = {};
});

afterEach(() => {
  process.env = originalEnv;
  jest.restoreAllMocks();
  rmSync(directory, { recursive: true, force: true });
});

describe('resolveOptions', () => {
  it('has defaults', () => {
    assert.deepEqual(resolveOptions(), {
      outputDirectory: directory,
      outputName: 'jest-sonar.xml',
      uniqueOutputName: false,
      relativePaths: false,
      reportTestSuiteErrors: false,
      noStackTrace: false,
    });
  });

  for (const [value, expected] of [[true, true], ['true', true], ['TRUE', true], [false, false], ['false', false]] as const) {
    it(`reads ${JSON.stringify(value)} as ${expected}`, () => {
      assert.equal(resolveOptions({ relativePaths: value as boolean }).relativePaths, expected);
    });
  }

  it('prefers the environment over package.json over reporter options', () => {
    writePackageJson(JSON.stringify({ '@casualbot/jest-sonar-reporter': { outputName: 'pkg.xml', outputDirectory: 'pkg' } }));
    process.env = { JEST_SONAR_OUTPUT_NAME: 'env.xml', JEST_SONAR_OUTPUT_DIR: '' };

    const options = resolveOptions({ outputName: 'reporter.xml', outputDirectory: 'reporter', projectRoot: 'root' });

    assert.equal(options.outputName, 'env.xml');
    assert.equal(options.outputDirectory, 'pkg');
    assert.equal(options.projectRoot, 'root');
  });

  it('finds package.json in a parent directory', () => {
    writePackageJson(JSON.stringify({ '@casualbot/jest-sonar-reporter': { outputName: 'parent.xml' } }));
    const child = path.join(directory, 'a', 'b');
    mkdirSync(child, { recursive: true });
    runIn(child);

    assert.equal(resolveOptions().outputName, 'parent.xml');
  });

  it('stops at the filesystem root when there is no package.json', () => {
    runIn(path.parse(directory).root);

    assert.equal(resolveOptions().outputName, 'jest-sonar.xml');
  });

  it('warns and carries on when package.json is not valid JSON', () => {
    writePackageJson('{');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    assert.equal(resolveOptions().outputName, 'jest-sonar.xml');
    assert.match(String(warn.mock.calls[0]?.[0]), /package\.json/);
  });
});

describe('resolveOutputPath', () => {
  const root = path.resolve('/project');
  const resolve = (options: Parameters<typeof resolveOptions>[0]) => resolveOutputPath(resolveOptions(options), root);

  it('joins the directory and name', () => {
    assert.equal(resolve({ outputDirectory: 'coverage', outputName: 'r.xml' }), path.join('coverage', 'r.xml'));
  });

  it('expands <rootDir>', () => {
    assert.equal(resolve({ outputDirectory: '<rootDir>/out' }), path.join(root, 'out', 'jest-sonar.xml'));
    assert.equal(resolve({ outputFile: '<rootDir>/file.xml' }), path.join(root, 'file.xml'));
  });

  it('lets outputFile override the directory and name', () => {
    assert.equal(resolve({ outputFile: 'a/b.xml', outputName: 'ignored.xml' }), 'a/b.xml');
  });

  it('leaves a literal outputFile for the filesystem to resolve, so symlinked parents work as in 2.x', () => {
    assert.equal(resolve({ outputFile: 'link/../report.xml' }), 'link/../report.xml');
  });

  it('makes a unique name on request', () => {
    assert.match(path.basename(resolve({ uniqueOutputName: true })), /^jest-sonar-reporter-[0-9a-f-]{36}\.xml$/);
  });
});

it('#6: every option and environment variable in the README takes effect', () => {
  const rows = [...readme.matchAll(/^\| `(\w+)` \| `(JEST_SONAR_\w+)` \|/gm)];
  const defaults = resolveOptions();

  assert.equal(rows.length, 8);
  for (const [, name = '', variable = ''] of rows) {
    const option = name as keyof Options;
    const value = typeof defaults[option] === 'boolean' ? true : 'documented';
    assert.equal(resolveOptions({ [option]: value })[option], value);
    process.env = { [variable]: String(value) };
    assert.equal(resolveOptions()[option], value);
    process.env = {};
  }
});
