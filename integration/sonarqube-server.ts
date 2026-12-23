import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { createProject, PACKAGE, readReportAsSonarQubeWould, removeProjects, root, runJest, statusByTestName } from './helpers.ts';

const FIXTURE_DIRECTORY = path.join(root, 'sonar-fixture');
const FIXTURE_PROJECT_KEY = 'jest-sonar-reporter-fixture';
const EXPECTED_MEASURES = { tests: '6', test_failures: '1', test_errors: '1', skipped_tests: '2' };
const reporterOptions = { outputDirectory: '.', relativePaths: true, reportTestSuiteErrors: true };

function createFixtureReport(): void {
  fs.rmSync(FIXTURE_DIRECTORY, { recursive: true, force: true });

  createProject(
    {
      'package.json': { jest: { reporters: ['default', [PACKAGE, reporterOptions]] } },
      'sonar-project.properties': [
        `sonar.projectKey=${FIXTURE_PROJECT_KEY}`,
        'sonar.sources=src',
        'sonar.tests=tests',
        'sonar.testExecutionReportPaths=jest-sonar.xml',
        'sonar.scm.disabled=true',
      ].join('\n'),
      'src/add.js': 'module.exports = (a, b) => a + b;\n',
      'tests/add.test.js': `const add = require('../src/add');
it('adds', () => expect(add(1, 2)).toBe(3));
it('adds negatives', () => expect(add(-1, -2)).toBe(-3));
it('fails', () => expect(add(1, 1)).toBe(3));
it.skip('is skipped', () => {});
it.todo('is still to do');
describe('outer', () => describe('inner', () => it('is nested', () => expect(add(0, 0)).toBe(0))));
it('has a control character \\u0000 in its name', () => {});
`,
      'tests/broken.test.js': "require('./missing');\n",
    },
    FIXTURE_DIRECTORY,
  );

  const run = runJest(FIXTURE_DIRECTORY);
  assert.equal(run.status, 1, run.output);

  const report = readReportAsSonarQubeWould(path.join(FIXTURE_DIRECTORY, 'jest-sonar.xml'));
  assert.equal(Object.keys(statusByTestName(report)).length, 8, run.output);
}

const SERVER = 'http://localhost:9000';
const DEFAULT_LOGIN_OF_A_DISPOSABLE_SERVER = `Basic ${btoa('admin:admin')}`;

async function request<T>(url: string, method = 'GET'): Promise<T> {
  const response = await fetch(new URL(url, SERVER), { method, headers: { authorization: DEFAULT_LOGIN_OF_A_DISPOSABLE_SERVER } });
  const body = await response.text();
  assert.ok(response.ok, `${method} ${url}: ${response.status} ${body}`);
  return JSON.parse(body) as T;
}

async function eventually<T>(what: string, attempt: () => Promise<T | undefined>): Promise<T> {
  let lastError: unknown;
  for (let remaining = 100; remaining > 0; remaining -= 1) {
    try {
      const result = await attempt();
      if (result !== undefined) return result;
    } catch (error) {
      lastError = error;
    }
    await sleep(3000);
  }
  throw new Error(`timed out waiting for ${what}`, { cause: lastError });
}

async function createScannerToken(): Promise<void> {
  await eventually('the server to start', async () => {
    const { status } = await request<{ status: string }>('api/system/status');
    return status === 'UP' ? status : undefined;
  });
  const { token } = await request<{ token: string }>('api/user_tokens/generate?name=ci', 'POST');
  console.log(`::add-mask::${token}`);
  fs.appendFileSync(process.env['GITHUB_OUTPUT']!, `token=${token}\n`);
}

async function verifyImportedMeasures(): Promise<void> {
  const taskFile = fs.readFileSync(path.join(FIXTURE_DIRECTORY, '.scannerwork', 'report-task.txt'), 'utf8');
  const taskUrl = /^ceTaskUrl=(.+)$/m.exec(taskFile)![1]!;
  const status = await eventually('the server to process the analysis', async () => {
    const { task } = await request<{ task: { status: string } }>(taskUrl);
    return ['PENDING', 'IN_PROGRESS'].includes(task.status) ? undefined : task.status;
  });
  assert.equal(status, 'SUCCESS');

  const { component } = await request<{ component: { measures: { metric: string; value: string }[] } }>(
    `api/measures/component?component=${FIXTURE_PROJECT_KEY}&metricKeys=${Object.keys(EXPECTED_MEASURES).join(',')}`,
  );
  const imported = Object.fromEntries(component.measures.map(({ metric, value }) => [metric, value]));
  console.log('Imported by SonarQube Server:', imported);
  assert.deepEqual(imported, EXPECTED_MEASURES);
}

const commands: Record<string, () => void | Promise<void>> = {
  fixture: () => {
    try {
      createFixtureReport();
    } finally {
      removeProjects();
      fs.rmSync(path.join(FIXTURE_DIRECTORY, 'node_modules'), { recursive: true, force: true });
    }
  },
  token: createScannerToken,
  verify: verifyImportedMeasures,
};

await commands[process.argv[2]!]!();
