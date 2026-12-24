# Jest Sonar Reporter

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jest-sonar-reporter&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jest-sonar-reporter)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=jest-sonar-reporter&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=jest-sonar-reporter)

`@casualbot/jest-sonar-reporter` writes Jest results in SonarQube's generic test execution format, documented for [SonarQube Server](https://docs.sonarsource.com/sonarqube-server/analyzing-source-code/test-coverage/generic-test-data) and [SonarQube Cloud](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/test-coverage/generic-test-data). It is derived from Christian W.'s [original work](https://github.com/3dmind/jest-sonar-reporter).

## Requirements

| Version | Node | Jest |
|---|---|---|
| 3.x | 26 or later | 30 |
| 2.x | 14 or later | older releases |

## Installation

```bash
npm install --save-dev @casualbot/jest-sonar-reporter jest
```

The package has no runtime dependencies. Jest is a peer dependency.

## Set it up as a Jest reporter

Add the package to `reporters`. Keep `'default'` in the list, or Jest stops printing its usual output. Use **one** of the following.

`jest.config.ts`:

```ts
import type { Config } from 'jest';

const config: Config = {
  reporters: [
    'default',
    ['@casualbot/jest-sonar-reporter', { outputDirectory: 'coverage', relativePaths: true }],
  ],
};

export default config;
```

`jest.config.js` (ES module; in a CommonJS project use `module.exports =`):

```js
/** @type {import('jest').Config} */
export default {
  reporters: [
    'default',
    ['@casualbot/jest-sonar-reporter', { outputDirectory: 'coverage', relativePaths: true }],
  ],
};
```

`package.json`:

```json
{
  "jest": {
    "reporters": [
      "default",
      ["@casualbot/jest-sonar-reporter", { "outputDirectory": "coverage", "relativePaths": true }]
    ]
  }
}
```

Command line, with the default options:

```bash
npx jest --reporters=default --reporters=@casualbot/jest-sonar-reporter
```

### Where the report lands

With the configurations above, `coverage/jest-sonar.xml`. With no options, `jest-sonar.xml` in the directory Jest was started from. Missing directories are created.

```xml
<testExecutions version="1">
  <file path="sum.test.js">
    <testCase name="sum adds" duration="2"/>
  </file>
</testExecutions>
```

## Send it to SonarQube

In `sonar-project.properties`:

```properties
sonar.sources=src
sonar.tests=src
sonar.test.inclusions=**/*.test.js,**/*.test.ts
sonar.exclusions=**/*.test.js,**/*.test.ts
sonar.testExecutionReportPaths=coverage/jest-sonar.xml
```

SonarQube only accepts results for files it indexes as **tests**, so change the patterns to match your test files. Run Jest before the scanner. This report carries test results only; for coverage, also set `sonar.javascript.lcov.reportPaths=coverage/lcov.info` and run `jest --coverage`.

## Results processor (alternative)

`testResultsProcessor` still works, but Jest recommends `reporters`. It takes no options on the entry, so configure it through `package.json` or the environment. Here `<rootDir>` means the current directory, because Jest does not pass its root to a processor.

```json
{
  "jest": { "testResultsProcessor": "@casualbot/jest-sonar-reporter" },
  "@casualbot/jest-sonar-reporter": { "outputDirectory": "coverage", "relativePaths": true }
}
```

## Options

Set options on the reporter entry, under a `@casualbot/jest-sonar-reporter` key in `package.json`, or with environment variables. When the same option is set in more than one place, the environment wins over `package.json`, which wins over the reporter entry. Booleans accept `true` or `"true"`.

| Option | Environment variable | Default | Description |
|---|---|---|---|
| `outputDirectory` | `JEST_SONAR_OUTPUT_DIR` | `process.cwd()` | Directory for the report. May start with `<rootDir>`. |
| `outputName` | `JEST_SONAR_OUTPUT_NAME` | `jest-sonar.xml` | File name of the report. |
| `outputFile` | `JEST_SONAR_OUTPUT_FILE` | | Full path of the report. Overrides the two above. |
| `uniqueOutputName` | `JEST_SONAR_UNIQUE_OUTPUT_NAME` | `false` | Name the report `jest-sonar-reporter-<uuid>.xml`. |
| `relativePaths` | `JEST_SONAR_RELATIVE_PATHS` | `false` | Write test file paths relative to the project root. |
| `projectRoot` | `JEST_SONAR_PROJECT_ROOT` | `process.cwd()` | Base for `relativePaths`. |
| `reportTestSuiteErrors` | `JEST_SONAR_REPORT_TEST_SUITE_ERRORS` | `false` | Report a test file that fails to run as one `error`. |
| `noStackTrace` | `JEST_SONAR_NO_STACK_TRACE` | `false` | Leave stack frames out of failures. |

## Migrating from 2.x

1. Upgrade to Node 26 or later and Jest 30. If you cannot, stay on 2.x: `npm install --save-dev @casualbot/jest-sonar-reporter@2`.
2. Install 3.x: `npm install --save-dev @casualbot/jest-sonar-reporter@3`.
3. Delete options that 3.0 removed: `suiteName`, `suiteNameTemplate`, `classNameTemplate`, `titleTemplate`, `ancestorSeparator`, `addFileAttribute`, `includeConsoleOutput`, `includeShortConsoleOutput`, `usePathForSuiteName`, `testSuitePropertiesFile`, `formatForSonar56`, and their environment variables. Apart from `formatForSonar56`, none of them changed the report.
4. If you set a boolean to some other non-empty string to turn it on, use `true`.
5. `uniqueOutputName: true` written as a boolean did nothing in 2.x and now gives each run a new file name. Remove it, or set `outputFile`, if `sonar.testExecutionReportPaths` expects a fixed name.
6. `noStackTrace` did nothing in 2.x, and neither did `reportTestSuiteErrors` up to 2.7.1. If you already set them, they now take effect.
7. Otherwise your `reporters` entry, output file name and `sonar.testExecutionReportPaths` stay the same.

The [changelog](CHANGELOG.md) lists every change.

## Development

```bash
npm ci
npm test
npm run test:coverage
npm run test:integration
npm run lint
```

- `npm test`: type check, build, then every test
- `npm run test:coverage`: the same, with a 100% coverage gate
- `npm run test:integration`: only the real Jest runs against the packed package
- `npm run lint`: ESLint, type-aware

The repository reports its own tests with the reporter: `jest.config.ts` loads the built package by name and writes `coverage/jest-sonar.xml`, which SonarCloud imports. The tests in `integration/` pack the package, install it into temporary projects and run Jest there with the configurations shown above.

See [CONTRIBUTING.md](CONTRIBUTING.md).

## AI disclosure

Version 3.0.0 was rewritten with an AI coding assistant, including its code, tests and documentation. Its behaviour is checked by the automated tests, and the maintainer decides what is merged and released. Contributions made with AI help are welcome on the same terms as any other: see [CONTRIBUTING.md](CONTRIBUTING.md).
