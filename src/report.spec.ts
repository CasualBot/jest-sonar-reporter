import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it, jest } from '@jest/globals';
import type { Options } from './options.ts';
import { buildReport } from './report.ts';
import type { AggregatedResult, AssertionResult, TestResult } from './types.ts';

const testFilePath = path.resolve('src/sum.spec.ts');

const options = (overrides: Partial<Options> = {}): Options => ({
  outputDirectory: '.',
  outputName: 'r.xml',
  uniqueOutputName: false,
  relativePaths: true,
  reportTestSuiteErrors: false,
  noStackTrace: false,
  ...overrides,
});

const assertion = (overrides: Partial<AssertionResult> = {}): AssertionResult =>
  ({ title: 'adds', fullName: 'sum adds', status: 'passed', duration: 5, failureMessages: [], ...overrides });

const results = (assertions: AssertionResult[], suite: Partial<TestResult> = {}): AggregatedResult =>
  ({ testResults: [{ testFilePath, testResults: assertions, ...suite }] });

const caseLines = (xml: string) => xml.split('\n').slice(2, -3).join('\n').trim();

const error = 'Error: boom\n    at Object.<anonymous> (sum.spec.ts:1:1)';

describe('buildReport', () => {
  it('writes a version 1 testExecutions document', () => {
    assert.equal(buildReport(results([assertion()]), options()), 
      [
        '<testExecutions version="1">',
        `  <file path="${path.join('src', 'sum.spec.ts')}">`,
        '    <testCase name="sum adds" duration="5"/>',
        '  </file>',
        '</testExecutions>',
        '',
      ].join('\n'));
  });

  it('keeps absolute paths unless asked for relative ones', () => {
    assert.ok(buildReport(results([]), options({ relativePaths: false })).includes(`<file path="${testFilePath}"/>`));
  });

  it('resolves relative paths against projectRoot', () => {
    assert.ok(buildReport(results([]), options({ projectRoot: 'src' })).includes('<file path="sum.spec.ts"/>'));
  });

  for (const status of ['pending', 'skipped', 'todo', 'disabled']) {
    it(`marks a ${status} test skipped`, () => {
      assert.ok(buildReport(results([assertion({ status })]), options()).includes('<skipped message="Test skipped"/>'));
    });
  }

  for (const [duration, expected] of [[1.6, 2], [-1, 0], [Number.NaN, 0], [null, 0], [undefined, 0]] as const) {
    it(`writes duration ${duration} as ${expected}`, () => {
      assert.ok(buildReport(results([assertion({ duration })]), options()).includes(`duration="${expected}"`));
    });
  }

  it('falls back to the title when there is no full name', () => {
    assert.ok(buildReport(results([assertion({ fullName: '' })]), options()).includes('name="adds"'));
  });

  it('puts every failure message in one failure element', () => {
    const xml = buildReport(results([assertion({ status: 'failed', failureMessages: [error, 'Error: two'] })]), options());

    assert.equal(caseLines(xml), 
      [
        '<testCase name="sum adds" duration="5">',
        '      <failure message="Error: boom">Error: boom',
        '    at Object.&lt;anonymous&gt; (sum.spec.ts:1:1)',
        '',
        'Error: two</failure>',
        '    </testCase>',
      ].join('\n'));
  });

  it('leaves out stack frames on request', () => {
    const xml = buildReport(results([assertion({ status: 'failed', failureMessages: [error] })]), options({ noStackTrace: true }));

    assert.ok(xml.includes('<failure message="Error: boom">Error: boom</failure>'));
  });

  const broken = { failureMessage: '  ● Test suite failed to run\n\n    SyntaxError' };

  it('reports a suite that failed to run as an error on request', () => {
    const xml = buildReport(results([], broken), options({ reportTestSuiteErrors: true }));

    assert.ok(xml.includes(`<testCase name="${path.join('src', 'sum.spec.ts')}" duration="0">`));
    assert.ok(xml.includes('<error message="● Test suite failed to run">'));
  });

  it('leaves a suite that failed to run empty by default', () => {
    assert.ok(!buildReport(results([], broken), options()).includes('<testCase'));
  });

  it('keeps message lines that merely start with "at" when leaving out stack frames', () => {
    const message = 'Error: bad schedule:\n  at noon: expected open\n    at run (a.ts:1:1)\n    at new Promise (<anonymous>)\n    at a.ts:2:2\n    at Array.map (native)';

    const xml = buildReport(results([assertion({ status: 'failed', failureMessages: [message] })]), options({ noStackTrace: true }));

    assert.ok(xml.includes('>Error: bad schedule:\n  at noon: expected open</failure>'), xml);
  });

  it('reports a suite error that happened after its tests ran', () => {
    const suite = { testExecError: new Error('teardown'), failureMessage: 'teardown failed' };

    const xml = buildReport(results([assertion()], suite), options({ reportTestSuiteErrors: true }));

    assert.ok(xml.includes('<testCase name="sum adds" duration="5"/>'), xml);
    assert.ok(xml.includes('<error message="teardown failed">'), xml);
  });

  it('leaves out a file whose path XML cannot hold, and says so', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const xml = buildReport(results([assertion()], { testFilePath: path.resolve('src/a\u0001.spec.ts') }), options());

    assert.equal(xml, '<testExecutions version="1"/>\n');
    assert.match(String(warn.mock.calls[0]?.[0]), /a\\u0001\.spec\.ts/);
    jest.restoreAllMocks();
  });

  it('keeps a path holding a terminal sequence that XML can carry', () => {
    const name = 'src/a\u009b31m.spec.ts';

    const xml = buildReport(results([], { testFilePath: path.resolve(name) }), options());

    assert.ok(xml.includes(`<file path="${path.normalize(name)}"/>`), xml);
  });

  it('drops colour codes from test names', () => {
    const xml = buildReport(results([assertion({ fullName: '\u001b[31mred\u001b[39m ok' })]), options());

    assert.ok(xml.includes('<testCase name="red ok" duration="5"/>'), xml);
  });
});
