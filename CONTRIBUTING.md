# Contributing

Thanks for helping. For anything larger than a small fix, open an issue first so we can agree on the approach.

## Setup

You need Node 26 or later.

```bash
npm ci
npm run lint
npm run test:coverage
```

Two TypeScript versions are installed on purpose: TypeScript 7 (`tsc`) type checks and builds, and TypeScript 6 is installed as `typescript` for typescript-eslint, which does not support 7 yet.

`npm run test:coverage` runs every test in Jest and reports the run through the built reporter. `npm run test:integration` runs only `integration/`, which packs the package and installs it into temporary projects. Both commands above must pass; CI runs them on every pull request, the integration tests on Windows too. CI also starts a throwaway SonarQube Community Build server, scans a small fixture with the reporter's XML and checks the imported test counts (`integration/sonarqube-server.ts`). Coverage is held at 100% for statements, lines, branches and functions.

## Changes

- No code comments, anywhere, including tests, configuration and workflows. Make the code explain itself through names and structure. The only exception is a directive a tool requires to work.
- Add or update a test for any change in behaviour. Unit tests sit next to the source (`src/*.spec.ts`); `integration/` runs the packed package in real Jest runs. A bug fix gets a test in `integration/regressions.test.ts` named after its issue.
- The package has no runtime dependencies. Discuss any new dependency, runtime or development, in an issue first.
- The report must stay readable by SonarQube's generic test execution format ([Server](https://docs.sonarsource.com/sonarqube-server/analyzing-source-code/test-coverage/generic-test-data), [Cloud](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/test-coverage/generic-test-data)).
- Use [Conventional Commits](https://www.conventionalcommits.org/), and mark breaking changes with `!` and a `BREAKING CHANGE:` footer.
- Keep `README.md` and `CHANGELOG.md` current. Do not bump the version: the publish workflow does.

2.x fixes go to the `2.x` branch, through a pull request into it.

## Releasing

Releases are manual: **Actions**, then **Publish to npm**, then **Run workflow**. Pick the branch and the bump, run it once with **Dry run** ticked, then again without.

| Line | Branch to pick | Bump | npm tag |
| --- | --- | --- | --- |
| 3.x | `main` | `major` for 3.0.0, then `patch` or `minor` | `latest` |
| 2.x | `2.x` | `patch` or `minor` | `latest-2` |

Each branch refuses a version outside its own line, so the `v2.*` and `v3.*` git tags cannot collide. Install a 2.x release with `npm install @casualbot/jest-sonar-reporter@latest-2`.

## AI assistance

You may use AI tools. You are responsible for what you submit: read it, understand it and test it. Say in the pull request if a substantial part was generated.
