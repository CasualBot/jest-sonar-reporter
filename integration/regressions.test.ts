import fs from 'node:fs';
import path from 'node:path';
import { afterAll, expect, it } from '@jest/globals';
import { createProject, packAndInstallOnce, PACKAGE, readReportAsSonarQubeWould, removeProjects, root, runJest, statusByTestName } from './helpers.ts';

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { dependencies?: object };

afterAll(removeProjects);

it('#34, #26: skipped and todo tests carry the message SonarQube requires', () => {
  const project = createProject({
    'package.json': { jest: { transform: {}, reporters: [[PACKAGE, { outputDirectory: 'coverage' }]] } },
    'skip.test.js': `
      it.skip('it.skip', () => {});
      xit('xit', () => {});
      it.todo('it.todo');
      describe.skip('describe.skip', () => { it('inside', () => {}); });
      it('runs', () => {});
    `,
  });

  runJest(project);

  const report = readReportAsSonarQubeWould(path.join(project, 'coverage', 'jest-sonar.xml'));
  expect(statusByTestName(report)).toEqual({
    'it.skip': 'skipped',
    xit: 'skipped',
    'it.todo': 'skipped',
    'describe.skip inside': 'skipped',
    runs: 'passed',
  });
  expect(report[0]!.cases.filter((c) => c.status === 'skipped').map((c) => c.message)).toEqual(Array(4).fill('Test skipped'));
});

it('#27: a project without any package.json finishes and writes a report', () => {
  const project = createProject({ 'a.test.js': "it('a', () => {});" });

  const run = runJest(project, ['--rootDir=.', '--config={"transform":{}}', '--reporters=default', `--reporters=${PACKAGE}`]);

  expect(run.status).toBe(0);
  expect(statusByTestName(readReportAsSonarQubeWould(path.join(project, 'jest-sonar.xml')))).toEqual({ a: 'passed' });
});

it('#22, #10: resolves by name as a reporter once installed', () => {
  const project = createProject({ 'package.json': { jest: { transform: {} } }, 'a.test.js': "it('a', () => {});" });

  const run = runJest(project, ['--reporters=default', `--reporters=${PACKAGE}`]);

  expect(run.status).toBe(0);
  expect(statusByTestName(readReportAsSonarQubeWould(path.join(project, 'jest-sonar.xml')))).toEqual({ a: 'passed' });
});

it('#5: the published package holds only the build output and the standard files', () => {
  const unexpected = packAndInstallOnce().files.filter((file) => !/^(lib\/[\w-]+\.(js|d\.ts)|package\.json|README\.md|LICENSE)$/.test(file));

  expect(unexpected).toEqual([]);
});

it('#40, #46: ships no runtime dependency that could carry an advisory', () => {
  expect(manifest.dependencies ?? {}).toEqual({});
});
