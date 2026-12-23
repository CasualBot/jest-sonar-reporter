import { failure } from './failure';

export const suiteError = (filePath: string, message: string): any => ({
  testCase: [
    { _attr: { name: filePath, duration: 0 } },
    { error: failure(message).failure },
  ],
});
