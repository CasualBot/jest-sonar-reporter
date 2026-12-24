import xml from 'xml';
import buildXmlReport from './buildXmlReport';

const report = (testResults: object[], options: Record<string, unknown> = {}) => xml(buildXmlReport({ testResults }, options));

const broken = { testFilePath: 'test/Broken.js', testResults: [], failureMessage: 'SyntaxError: nope\n  at x', testExecError: {} };

describe('characters XML cannot hold', () => {
  test('are removed from names, messages and failure bodies', () => {
    const actual = report([{
      testFilePath: 'test/Foo\u0002Test.js',
      testResults: [{ fullName: 'nul\u0000 case 🎉', status: 'failed', failureMessages: ['bo\u0001om\n\u001b[38;5;1mred\ufffe'] }],
    }]);

    expect([...actual].filter((char) => (char < ' ' && !'\t\n\r'.includes(char)) || char === '\ufffe')).toEqual([]);
    expect(actual).toContain('path="test/FooTest.js"');
    expect(actual).toContain('name="nul case 🎉"');
    expect(actual).toContain('message="boom"');
  });
});

describe('reportTestSuiteErrors', () => {
  test.each([true, 'true'])('reports a file that could not run when set to %p', (reportTestSuiteErrors) => {
    const actual = report([broken], { reportTestSuiteErrors });

    expect(actual).toContain('<testCase name="test/Broken.js" duration="0"><error message="SyntaxError: nope"><![CDATA[SyntaxError: nope\n  at x]]></error></testCase>');
  });

  test.each([false, 'false', undefined])('leaves the file empty when set to %p', (reportTestSuiteErrors) => {
    expect(report([broken], { reportTestSuiteErrors })).not.toContain('<testCase');
  });
});

describe('relativePaths', () => {
  const absolute = `${process.cwd()}/test/Foo.js`;
  const files = [{ testFilePath: absolute, testResults: [] }];

  test.each([false, 'false', 'FALSE', undefined])('keeps absolute paths when set to %p', (relativePaths) => {
    expect(report(files, { relativePaths })).toContain(`path="${absolute}"`);
  });

  test.each([true, 'true'])('writes relative paths when set to %p', (relativePaths) => {
    expect(report(files, { relativePaths })).toContain('path="test/Foo.js"');
  });
});

describe('a test with several errors', () => {
  test('writes the single failure SonarQube allows, holding every message', () => {
    const actual = report([{
      testFilePath: 'test/Foo.js',
      testResults: [{ fullName: 'fails twice', status: 'failed', failureMessages: ['Error: first\n  at a', 'Error: second\n  at b'] }],
    }]);

    expect(actual.match(/<failure /g)).toHaveLength(1);
    expect(actual).toContain('<failure message="Error: first"><![CDATA[Error: first\n  at a\n\nError: second\n  at b]]></failure>');
  });
});
