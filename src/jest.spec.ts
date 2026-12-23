// Runs the built package inside real Jest runs, the way a user's project would.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { after, before, it } from 'node:test';

const reporterPath = path.resolve('lib/index.js');
const jestBin = path.join(path.dirname(createRequire(import.meta.url).resolve('jest/package.json')), 'bin/jest.js');

const tests = `
describe('sum', () => {
  it('adds <numbers> & "strings"', () => expect(1 + 1).toBe(2));
  it('fails', () => expect(1).toBe(2));
  it.skip('is skipped', () => {});
  it.todo('is still to do');
});
`;

let project: string;

const write = (name: string, content: string) => writeFileSync(path.join(project, name), content);

function runJest(config: object): string {
  write('package.json', JSON.stringify({ jest: { transform: {}, ...config } }));
  const run = spawnSync(process.execPath, [jestBin, '--ci'], { cwd: project, encoding: 'utf8', env: { PATH: process.env['PATH'] } });
  // The fixture has a failing test, so Jest must exit 1: anything else means the run itself broke.
  assert.equal(run.status, 1, run.stderr);
  assert.match(run.stderr, /1 failed/);
  return readFileSync(path.join(project, 'jest-sonar.xml'), 'utf8');
}

before(() => {
  project = mkdtempSync(path.join(os.tmpdir(), 'sonar-jest-'));
  write('sum.test.js', tests);
  write('broken.test.js', 'this is not javascript');
});

after(() => rmSync(project, { recursive: true, force: true }));

const expected = [
  '<testCase name="sum adds &lt;numbers&gt; &amp; &quot;strings&quot;"',
  '<failure message="Error: expect(received).toBe(expected) // Object.is equality">',
  '<skipped message="Test skipped"/>',
  '<testCase name="sum is still to do" duration="0">',
];

const options = { relativePaths: true, reportTestSuiteErrors: true };
const asReporter = { reporters: ['default', [reporterPath, options]] };

for (const [name, config] of [
  ['a reporter', asReporter],
  ['a testResultsProcessor', { testResultsProcessor: reporterPath }],
] as const) {
  it(`works as ${name}`, { timeout: 60_000 }, () => {
    const xml = runJest(config);

    for (const line of expected) {
      assert.ok(xml.includes(line), `missing ${line} in:\n${xml}`);
    }
  });
}

it('reports a file that cannot be run', { timeout: 60_000 }, () => {
  const xml = runJest(asReporter);

  assert.ok(xml.includes('<file path="broken.test.js">'), xml);
  assert.ok(xml.includes('<error message="● Test suite failed to run">'), xml);
});
