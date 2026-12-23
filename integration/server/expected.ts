import path from 'node:path';
import { root } from '../helpers.ts';

export const FIXTURE_DIRECTORY = path.join(root, 'sonar-fixture');
export const FIXTURE_PROJECT_KEY = 'jest-sonar-reporter-fixture';

export const EXPECTED_MEASURES = { tests: '6', test_failures: '1', test_errors: '1', skipped_tests: '2' };
