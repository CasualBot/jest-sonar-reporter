import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, it, jest } from '@jest/globals';
import * as entry from './index.ts';

const JestSonarReporter = entry.default;
const results = { testResults: [] };
const emptyReport = '<testExecutions version="1"/>\n';

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(path.join(os.tmpdir(), 'sonar-reporter-'));
});

afterEach(() => {
  jest.restoreAllMocks();
  rmSync(directory, { recursive: true, force: true });
});

it('writes the report when a run completes, creating directories', () => {
  const reporter = new JestSonarReporter({ rootDir: directory }, { outputDirectory: '<rootDir>/a/b' });

  reporter.onRunComplete(new Set(), results);

  assert.equal(readFileSync(path.join(directory, 'a', 'b', 'jest-sonar.xml'), 'utf8'), emptyReport);
});

it('works as a testResultsProcessor and hands the results back', () => {
  jest.spyOn(process, 'cwd').mockReturnValue(directory);

  assert.equal(JestSonarReporter(results), results);
  assert.equal(readFileSync(path.join(directory, 'jest-sonar.xml'), 'utf8'), emptyReport);
});

it('is what require() returns, as in 2.x', () => {
  assert.equal(entry['module.exports'], JestSonarReporter);
});
