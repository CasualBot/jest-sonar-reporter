import { stripTypeScriptTypes } from 'node:module';

const eraseTypesKeepingLineAndColumnPositions = (source: string) => ({ code: stripTypeScriptTypes(source) });

export default { process: eraseTypesKeepingLineAndColumnPositions };
