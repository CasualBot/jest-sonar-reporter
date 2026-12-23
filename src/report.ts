import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { Options } from './options.ts';
import type { AggregatedResult, AssertionResult, TestResult } from './types.ts';
import { isRepresentable, toXml, type XmlElement } from './xml.ts';

const SKIPPED = new Set<string>(['pending', 'skipped', 'todo', 'disabled']);

const STACK_FRAME_ENDING_IN_POSITION_OR_PLACEHOLDER = /^\s+at .*(?::\d+:\d+\)?|<anonymous>\)?|native\)?)$/;

function problem(name: 'failure' | 'error', messages: string[], options: Options): XmlElement {
  let text = stripVTControlCharacters(messages.join('\n\n'));
  if (options.noStackTrace) {
    text = text.split('\n').filter((line) => !STACK_FRAME_ENDING_IN_POSITION_OR_PLACEHOLDER.test(line)).join('\n').trimEnd();
  }
  const firstLine = text.trim().split('\n', 1)[0]!.trim();
  return { name, attributes: { message: firstLine }, text };
}

const wholeMilliseconds = (duration: number | null | undefined): number => Math.max(0, Math.round(duration || 0));

function singleStatusSonarQubeReads(result: AssertionResult, options: Options): XmlElement[] {
  if (result.status === 'failed') {
    return [problem('failure', result.failureMessages, options)];
  }
  return SKIPPED.has(result.status) ? [{ name: 'skipped', attributes: { message: 'Test skipped' } }] : [];
}

function testCase(result: AssertionResult, options: Options): XmlElement {
  return {
    name: 'testCase',
    attributes: { name: stripVTControlCharacters(result.fullName || result.title), duration: wholeMilliseconds(result.duration) },
    children: singleStatusSonarQubeReads(result, options),
  };
}

function fileLevelError(suite: TestResult, filePath: string, options: Options): XmlElement[] {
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

export function buildReport(results: AggregatedResult, options: Options): string {
  const root = path.resolve(options.projectRoot ?? '.');
  const files = results.testResults.flatMap((suite): XmlElement[] => {
    const filePath = options.relativePaths ? path.relative(root, suite.testFilePath) : suite.testFilePath;
    const sonarQubeWouldNotFindTheFile = !isRepresentable(filePath);
    if (sonarQubeWouldNotFindTheFile) {
      console.warn(`jest-sonar-reporter: left out ${JSON.stringify(filePath)}: its path has characters XML cannot hold.`);
      return [];
    }
    const nothingRan = suite.testResults.length === 0;
    const failedOutsideItsTests = Boolean(suite.testExecError);
    return [{
      name: 'file',
      attributes: { path: filePath },
      children: [
        ...suite.testResults.map((result) => testCase(result, options)),
        ...(nothingRan || failedOutsideItsTests ? fileLevelError(suite, filePath, options) : []),
      ],
    }];
  });
  return `${toXml({ name: 'testExecutions', attributes: { version: 1 }, children: files })}\n`;
}
