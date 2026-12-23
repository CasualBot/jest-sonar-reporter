import type { XmlObject } from 'xml';
import { failure } from './failure';

export const suiteError = (filePath: string, message: string): XmlObject => ({
  testCase: [
    { _attr: { name: filePath, duration: 0 } },
    { error: failure(message).failure },
  ],
});
