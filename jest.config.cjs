// Jest runs the integration tests only; unit tests run on node:test.
/** @type {import('jest').Config} */
module.exports = {
  roots: ['<rootDir>/integration'],
  testMatch: ['**/*.test.cjs'],
  transform: {},
  testTimeout: 60_000,
  // The reporter reports its own integration run, and SonarCloud imports the result.
  reporters: ['default', ['<rootDir>/lib/index.js', { outputDirectory: 'coverage', relativePaths: true, reportTestSuiteErrors: true }]],
};
