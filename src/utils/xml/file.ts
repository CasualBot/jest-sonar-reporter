import { testCase } from './testCase';
import { suiteError } from './suiteError';
import { xmlText } from './xmlText';
import * as path from 'path';

const isSwitchedOn = (value: unknown): boolean => Boolean(value) && String(value).toLowerCase() !== 'false';

export default (testResult: any, relativePaths: unknown = false, projectRoot: string | null = null, reportTestSuiteErrors: unknown = false): any  => {
    const relativeRoot = projectRoot == null ? process.cwd() : path.resolve(projectRoot);
    const filePath = xmlText(isSwitchedOn(relativePaths) ? path.relative(relativeRoot, testResult.testFilePath) : testResult.testFilePath);

    const testCases = testResult.testResults.map(testCase)

    const couldNotRun = testResult.testResults.length === 0 && Boolean(testResult.failureMessage);
    if (couldNotRun && isSwitchedOn(reportTestSuiteErrors)) {
        testCases.push(suiteError(filePath, testResult.failureMessage));
    }

    return {file: [{_attr: { path: filePath }}].concat(testCases)}
}
