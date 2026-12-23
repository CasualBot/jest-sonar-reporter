# 3.0.0

A rewrite in TypeScript. 2.x stays available for older Node and Jest versions. Built with TypeScript 7.1; tests run on Jest and are reported by this reporter.

## Breaking changes
- Requires Node 26 or later and Jest 30 (`peerDependencies`).
- The package is now an ES module. `require()` still returns the reporter.
- Removed `formatForSonar56` (`JEST_SONAR_56_FORMAT`): the `<unitTest>` root is deprecated by SonarQube.
- Removed options that 2.x accepted but never applied to the report: `suiteName`, `suiteNameTemplate`, `classNameTemplate`, `titleTemplate`, `ancestorSeparator`, `addFileAttribute`, `includeConsoleOutput`, `includeShortConsoleOutput`, `usePathForSuiteName`, `testSuitePropertiesFile` and their environment variables.
- A boolean option is on only for `true` or `"true"`. In 2.x, `formatForSonar56` (and `relativePaths` up to 2.7.1) was on for any non-empty string, including `"false"`.
- A failed test now has one `<failure>` element holding every message. SonarQube reads only the first.
- Importing deep paths such as `lib/src/...` is no longer possible.

## Fixes
- Control characters in test names or failure messages no longer make SonarQube reject the whole report. A test file whose own path has such characters is left out with a warning.
- `reportTestSuiteErrors`, `noStackTrace` and `uniqueOutputName: true` (as a boolean) now work.
- `disabled` tests are reported as skipped instead of passed.
- Durations are always whole, non-negative milliseconds.
- With `reportTestSuiteErrors`, a failure after the tests ran (such as a throwing `afterAll`) is reported.
- As a `testResultsProcessor`, `<rootDir>` now means the current directory instead of a folder literally named `<rootDir>`.
- No runtime dependencies (`xml` and `mkdirp` are gone).
- Linting uses ESLint 10 with type-aware typescript-eslint, which runs on TypeScript 6 installed beside TypeScript 7.

# 2.4.0 
- Fix package name in README (scanner -> reporter) #23
- Add files to solve NPM 10 lib/src strip problem #22
- Add projectRoot option for relativePaths #20

# 2.2.5
- fix: update documentation in README

# 2.2.4
- chore: update CHANGELOG
- fix: add .scarnnerwork to npmignore and add CHANGELOG

# 2.2.3

- fix: update readme
- set proper version
- Update README.md
- Update LICENSE
- Update README.md
- update version
- Update README (#4)
- update readme (#3)
- Update to create jest-sonar-reporter (#1)
- Merge branch 'master' into develop
- Merge develop to release version v2.0.0
- Chore: Add templates for GitHub.
- Chore: Update keywords for NPM.
- Documentation: Update LICENSE
- Merge branch 'jest-sonar-reporter-11' into develop
- Documentation: Support different configuration environments.
- Refactoring: Reduce cyclomatic complexity.
- Feature: Support different configuration environments.
- Refactoring: Export default configuration.
- Refactoring: Reorganise project structure.
- Chore: Ignore test report.
- Refactoring: Reduce cyclomatic complexity.
- Fix: Fetch quality status from SonarCloud.
- Fix: Coverage Broken: metrics.isEmpty is not a function at tableRow
- Chore: Update minimum Node version to 8 LTS.
- Merge branch 'jest-sonar-reporter-14' into develop
- Fix: Fetch quality status from SonarCloud.
- Feature: Drop support for env-cmd.
- Chore: Upgrade dev dependencies.
- Merge branch 'master' into develop
- Merge develop to release version v1.3.0
- Ensure Node4 compatibility.
- Merge pull request #12 from Dubes/support_for_sonar_5_6
- jest-sonar-reporter-13 Sonarqube addon has been renamed to Sonarcloud.
- Undo changes done by prettier
- Add support for Sonarqube 5.6.x
- Merge branch 'master' into develop
- Merge branch 'develop'
- v1.2.0-4
- Travis needs organization key for SonarQube.
- Update token for SonarQube.
- Deprecate old configuration option.
- Fixes typo.
- jest-sonar-reporter-9 Adds documentation for the new configuration options.
- Configure scanned branches.
- Adds script to update Sonar's project version.
- Upgrades version of Jest.
- jest-sonar-reporter-8 Adds support to use package.json for configuration.
- Refactoring
- Cleans up generated reports.
- Merge pull request #7 from qtell/master
- testResultsProcessor function is now required to return the modified results
- v1.1.0
- jest-sonar-reporter-5 Add support for stack traces.
- Enable debug output.
- jest-sonar-reporter-4 Replace TestExecutions class with function.
- jest-sonar-reporter-3 Replace File class with function.
- jest-sonar-reporter-2 Replace TestCase class with function.
- jest-sonar-reporter-1 Replace Failure class with function.
- Run tests with coverage.
- Provide proper documentation.
- Provide information for publishing.
- Travis CI integration.
- Import test results and coverage information into Sonar.
- Write test results into XML file.
- Use 'fullName' and 'duration' for test case.
- Test full report.
- Adds failure tag with message information.
- Adds test case tag with name and duration information.
- Adds file tag with path information.
- Adds root tag with version information.
- Project setup.
- Initial commit
