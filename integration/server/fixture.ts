import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createProject, PACKAGE, readReportAsSonarQubeWould, runJest, statusByTestName } from '../helpers.ts';
import { FIXTURE_DIRECTORY, FIXTURE_PROJECT_KEY } from './expected.ts';

const reporterOptions = { outputDirectory: '.', relativePaths: true, reportTestSuiteErrors: true };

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
