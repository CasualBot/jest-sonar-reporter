import type { Config } from 'jest';

const config: Config = {
  roots: ['<rootDir>/src', '<rootDir>/integration'],
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
  extensionsToTreatAsEsm: ['.ts'],
  transform: { '\\.ts$': '<rootDir>/jest.transform.ts' },
  testTimeout: 60_000,
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.spec.ts', '!src/types.ts'],
  coverageReporters: ['text', 'lcov'],
  coverageThreshold: { global: { branches: 100, functions: 100, lines: 100, statements: 100 } },
  // Every test in this repository is reported by the built package, configured as a user would, and SonarCloud
  // imports the result.
  reporters: ['default', ['@casualbot/jest-sonar-reporter', { outputDirectory: 'coverage', relativePaths: true, reportTestSuiteErrors: true }]],
};

export default config;
