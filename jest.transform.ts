// Jest cannot run TypeScript itself. Node can erase the types, so no transpiler is needed.
// Erased types become spaces, which keeps line and column numbers exact for coverage and stack traces.
import { stripTypeScriptTypes } from 'node:module';

export default {
  process: (source: string) => ({ code: stripTypeScriptTypes(source) }),
};
