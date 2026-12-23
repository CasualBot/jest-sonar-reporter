import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { Options } from './options.ts';
import type { AggregatedResult, AssertionResult, TestResult } from './types.ts';
import { isRepresentable, toXml, type XmlElement } from './xml.ts';

const SKIPPED = new Set<string>(['pending', 'skipped', 'todo', 'disabled']);

// A frame ends in a position or a placeholder, unlike a message line that happens to start with "at".
const STACK_FRAME = /^\s+at .*(?::\d+:\d+\)?|<anonymous>\)?|native\)?)$/;

/** A `failure` or `error` child: the first line as the summary, everything as the body. */
function problem(name: 'failure' | 'error', messages: string[], options: Options): XmlElement {
  let text = stripVTControlCharacters(messages.join('\n\n'));
  if (options.noStackTrace) {
    text = text.split('\n').filter((line) => !STACK_FRAME.test(line)).join('\n').trimEnd();
  }
  const summary = text.trim().split('\n', 1)[0]!.trim();
  return { name, attributes: { message: summary }, text };
}

function testCase(result: AssertionResult, options: Options): XmlElement {
  const element: XmlElement = {
    name: 'testCase',
    attributes: {
      name: result.fullName || result.title,
      // SonarQube requires a whole number of milliseconds.
      duration: Math.max(0, Math.round(result.duration || 0)),
    },
  };
  // SonarQube reads only the first child, so a test gets at most one.
  if (result.status === 'failed') {
    element.children = [problem('failure', result.failureMessages, options)];
  } else if (SKIPPED.has(result.status)) {
    element.children = [{ name: 'skipped', attributes: { message: 'Test skipped' } }];
  }
  return element;
}

/** A failure that belongs to the file rather than to one of its tests. */
function suiteError(suite: TestResult, filePath: string, options: Options): XmlElement[] {
  if (!options.reportTestSuiteErrors || !suite.failureMessage) {
    return [];
  }
  return [
    {
      name: 'testCase',
      attributes: { name: filePath, duration: 0 },
      children: [problem('error', [suite.failureMessage], options)],
    },
  ];
}

/** Builds a SonarQube generic test execution report. */
export function buildReport(results: AggregatedResult, options: Options): string {
  const root = path.resolve(options.projectRoot ?? '.');
  const files = results.testResults.flatMap((suite): XmlElement[] => {
    const filePath = options.relativePaths ? path.relative(root, suite.testFilePath) : suite.testFilePath;
    // SonarQube finds the test file by this path, so an altered one would be worse than none.
    if (!isRepresentable(filePath)) {
      console.warn(`jest-sonar-reporter: left out ${JSON.stringify(filePath)}: its path has characters XML cannot hold.`);
      return [];
    }
    return [{
      name: 'file',
      attributes: { path: filePath },
      children: [
        ...suite.testResults.map((result) => testCase(result, options)),
        // `testExecError` with results means something such as an `afterAll` hook threw.
        ...(suite.testResults.length === 0 || suite.testExecError ? suiteError(suite, filePath, options) : []),
      ],
    }];
  });
  return `${toXml({ name: 'testExecutions', attributes: { version: 1 }, children: files })}\n`;
}
