# Jest Sonar Reporter

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jest-sonar-reporter&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jest-sonar-reporter)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=jest-sonar-reporter&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=jest-sonar-reporter)

`@casualbot/jest-sonar-reporter` writes Jest results in SonarQube's [generic test execution format](https://docs.sonarsource.com/sonarqube-server/analyzing-source-code/test-coverage/generic-test-data) (SonarQube Server and Cloud). It is derived from Christian W.'s [original work](https://github.com/3dmind/jest-sonar-reporter).

## Requirements

| Version | Node | Jest |
|---|---|---|
| 3.x | 26 or later | 30 |
| 2.x | 14 or later | older releases |

## Installation

```bash
npm install --save-dev @casualbot/jest-sonar-reporter
```

## Usage

```js
// jest.config.js
export default {
  reporters: [
    'default',
    ['@casualbot/jest-sonar-reporter', { outputDirectory: 'coverage', relativePaths: true }],
  ],
};
```

Or from the command line:

```bash
jest --reporters=default --reporters=@casualbot/jest-sonar-reporter
```

Then point the scanner at the report, in `sonar-project.properties`:

```properties
sonar.testExecutionReportPaths=coverage/jest-sonar.xml
```

SonarQube only accepts results for files it indexes as **tests**, so `sonar.tests` (and `sonar.test.inclusions`) must cover your test files.

`testResultsProcessor` still works, but Jest recommends `reporters`:

```json
{ "testResultsProcessor": "@casualbot/jest-sonar-reporter" }
```

## Configuration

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

## Upgrading from 2.x

See the [changelog](CHANGELOG.md).

## Development

```bash
npm ci
npm test                # type check, build, unit and end-to-end tests
npm run test:coverage   # the same, with a 100% coverage gate
npm run lint            # oxlint, type-aware
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## AI disclosure

Version 3.0.0 was rewritten with an AI coding assistant, including its code, tests and documentation. Its behaviour is checked by the automated tests, and the maintainer decides what is merged and released. Contributions made with AI help are welcome on the same terms as any other: see [CONTRIBUTING.md](CONTRIBUTING.md).
