# Contributing

Thanks for helping. For anything larger than a small fix, open an issue first so we can agree on the approach.

## Setup

You need Node 26 or later.

```bash
npm ci
npm run lint
npm run test:coverage
npm run test:integration
```

Two TypeScript versions are installed on purpose: TypeScript 7 (`tsc`) type checks and builds, and TypeScript 6 is installed as `typescript` for typescript-eslint, which does not support 7 yet.

`npm run test:integration` runs the Jest tests in `integration/` against the built package. All three must pass; CI runs them on every pull request, the integration tests on Windows too. Unit test coverage is held at 100% for lines, branches and functions.

## Changes

- Add or update a test for any change in behaviour. Unit tests sit next to the source (`src/*.spec.ts`); `integration/` runs the built package in real Jest runs. A bug fix gets a test in `integration/regressions.test.cjs` named after its issue.
- The package has no runtime dependencies. Discuss any new dependency, runtime or development, in an issue first.
- The report must stay readable by SonarQube's [generic test execution format](https://docs.sonarsource.com/sonarqube-server/analyzing-source-code/test-coverage/generic-test-data).
- Use [Conventional Commits](https://www.conventionalcommits.org/), and mark breaking changes with `!` and a `BREAKING CHANGE:` footer.
- Keep `README.md` and `CHANGELOG.md` current. Do not bump the version: the publish workflow does.

2.x fixes go to the `2.x` branch.

## AI assistance

You may use AI tools. You are responsible for what you submit: read it, understand it and test it. Say in the pull request if a substantial part was generated.
