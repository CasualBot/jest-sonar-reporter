import { failure } from "./failure";
import { xmlText } from "./xmlText";

export const testCase = (testResult: any): any => {
  let failures;
  const aTestCase = {
    _attr: {
      name: xmlText(testResult.fullName || testResult.title || ''),
      duration: testResult.duration || 0
    }
  }

  if (testResult.status === 'failed') {
    failures = failure(testResult.failureMessages.join('\n\n'))
    return {testCase: [aTestCase].concat(failures)}
  } else if (testResult.status === 'pending' || testResult.status === 'skipped' || testResult.status === 'todo') {
    return {
      testCase: [aTestCase].concat({
        skipped: {
          _attr: {
            message: "Test skipped"
          },
        },
      } as any),
    };
  }
  return {testCase: aTestCase}
}
