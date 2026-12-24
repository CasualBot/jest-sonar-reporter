import fs from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from '@jest/globals';
import { createProject, PACKAGE, readReportAsSonarQubeWould, removeProjects, root, runJest, statusByTestName } from './helpers.ts';

afterAll(removeProjects);

const sum = `
describe('sum', () => {
  it('adds', () => expect(1 + 1).toBe(2));
  it('fails', () => expect(1).toBe(2));
});
`;

const options = { outputDirectory: 'coverage', relativePaths: true };
const entry = ['default', [PACKAGE, options]];
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8').replaceAll('\r\n', '\n');

function codeBlockFromReadmeAfter(lead: string): string {
  const block = new RegExp('```\\w+\\n([\\s\\S]*?)```').exec(readme.slice(readme.indexOf(`\n${lead}`)));
  if (!readme.includes(`\n${lead}`) || !block) throw new Error(`no README example after "${lead}"`);
  return block[1]!;
}

describe('the configurations in the README', () => {
  const javascript = () => codeBlockFromReadmeAfter('`jest.config.js`');
  const styles: Record<string, () => Record<string, string>> = {
    'jest.config.ts': () => ({ 'package.json': '{}', 'jest.config.ts': codeBlockFromReadmeAfter('`jest.config.ts`:') }),
    'jest.config.js as an ES module': () => ({ 'package.json': '{"type":"module"}', 'jest.config.js': javascript() }),
    'jest.config.js as CommonJS': () => ({
      'package.json': '{}',
      'jest.config.js': javascript().replace('export default', 'module.exports ='),
    }),
    'the package.json jest key': () => ({ 'package.json': codeBlockFromReadmeAfter('`package.json`:') }),
    testResultsProcessor: () => ({ 'package.json': codeBlockFromReadmeAfter('`testResultsProcessor` still works') }),
  };

  it.each(Object.entries(styles))('writes a valid report from %s', (_, files) => {
    const project = createProject({ ...files(), 'sum.test.js': sum });

    const run = runJest(project);

    expect(run.output).toContain('1 failed');
    const report = readReportAsSonarQubeWould(path.join(project, 'coverage', 'jest-sonar.xml'));
    expect(report.map((file) => file.path)).toEqual(['sum.test.js']);
    expect(statusByTestName(report)).toEqual({ 'sum adds': 'passed', 'sum fails': 'failure' });
  });
});

describe('other ways to configure it', () => {
  it('writes a valid report when named on the command line', () => {
    const project = createProject({ 'package.json': { jest: { transform: {} } }, 'sum.test.js': sum });

    runJest(project, ['--reporters=default', `--reporters=${PACKAGE}`]);

    expect(statusByTestName(readReportAsSonarQubeWould(path.join(project, 'jest-sonar.xml')))).toEqual({ 'sum adds': 'passed', 'sum fails': 'failure' });
  });

  it('lets environment variables override the configuration', () => {
    const project = createProject({ 'package.json': { jest: { transform: {}, reporters: entry } }, 'sum.test.js': sum });

    runJest(project, [], { JEST_SONAR_OUTPUT_FILE: '<rootDir>/out/env.xml' });

    expect(readReportAsSonarQubeWould(path.join(project, 'out', 'env.xml'))).toHaveLength(1);
  });
});

describe('awkward cases', () => {
  const config = { transform: {}, reporters: [[PACKAGE, { ...options, reportTestSuiteErrors: true }]] };
  const run = (files: Record<string, string>, jestConfig: object = config) => {
    const project = createProject({ 'package.json': { jest: jestConfig }, ...files });
    runJest(project);
    return readReportAsSonarQubeWould(path.join(project, 'coverage', 'jest-sonar.xml'));
  };

  it('escapes markup and drops control characters in names and messages', () => {
    const report = run({
      'odd.test.js': `
        it('<a> & "b" ]]> \\u0000\\u0007 \\u001b[31mred\\u001b[0m 🎉', () => {});
        it('throws', () => { throw new Error('</failure> & \\u0001 done'); });
      `,
    });

    expect(statusByTestName(report)).toEqual({ '<a> & "b" ]]>  red 🎉': 'passed', throws: 'failure' });
    expect(report[0]!.cases[1]!.message).toBe('Error: </failure> & \u0001 done'.replace('\u0001', ''));
  });

  it('reports every file', () => {
    const report = run({ 'a.test.js': "it('a', () => {});", 'nested/b.test.js': "it('b', () => {});" });

    expect(report.map((file) => file.path).sort()).toEqual(['a.test.js', path.join('nested', 'b.test.js')]);
  });

  it('reports every project of a multi-project run', () => {
    const report = run(
      { 'one/a.test.js': "it('in one', () => {});", 'two/b.test.js': "it('in two', () => {});" },
      {
        reporters: config.reporters,
        projects: ['one', 'two'].map((name) => ({ displayName: name, rootDir: name, transform: {} })),
      },
    );

    expect(statusByTestName(report)).toEqual({ 'in one': 'passed', 'in two': 'passed' });
  });

  it('reports a file that cannot be loaded as an error', () => {
    const report = run({ 'broken.test.js': 'this is not javascript', 'ok.test.js': "it('ok', () => {});" });

    expect(statusByTestName(report)).toEqual({ 'broken.test.js': 'error', ok: 'passed' });
  });

  it('reports a hook that fails after the tests passed', () => {
    const report = run({ 'hook.test.js': "afterAll(() => { throw new Error('teardown'); }); it('ok', () => {});" });

    expect(statusByTestName(report)).toEqual({ ok: 'passed', 'hook.test.js': 'error' });
  });

  it('reports a retried test once, with its final result', () => {
    const report = run({
      'retry.test.js': "jest.retryTimes(2); let n = 0; it('flaky', () => expect(++n).toBe(2));",
    });

    expect(report[0]!.cases).toEqual([expect.objectContaining({ name: 'flaky', status: 'passed' })]);
  });

  it('keeps the whole describe path of deeply nested and generated tests', () => {
    const deep = path.join('src', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'deep.test.js');
    const report = run({
      [deep]: `
        const levels = Array.from({ length: 12 }, (_, i) => 'level' + (i + 1));
        const nest = ([name, ...rest], body) => describe(name, () => (rest.length ? nest(rest, body) : body()));
        nest(levels, () => it('leaf', () => {}));
        describe('left', () => { it('same title', () => {}); });
        describe('right', () => { it('same title', () => expect(1).toBe(2)); });
        describe.each([1, 2])('table %i', (row) => {
          describe.each(['x', 'y'])('column %s', (column) => {
            it.each([true, false])('cell %s', () => {});
          });
        });
        describe('outer', () => { describe.skip('skipped', () => { describe('inner', () => { it('never', () => {}); }); }); });
      `,
    });

    expect(report.map((file) => file.path)).toEqual([deep]);
    const names = report[0]!.cases.map((c) => c.name);
    expect(names).toContain(`${Array.from({ length: 12 }, (_, i) => `level${i + 1}`).join(' ')} leaf`);
    expect(names.filter((name) => name.startsWith('table '))).toEqual(
      [1, 2].flatMap((row) => ['x', 'y'].flatMap((column) => [true, false].map((cell) => `table ${row} column ${column} cell ${cell}`))),
    );
    expect(statusByTestName(report)).toMatchObject({
      'left same title': 'passed',
      'right same title': 'failure',
      'outer skipped inner never': 'skipped',
    });
    expect(names).toHaveLength(12);
  });
});
