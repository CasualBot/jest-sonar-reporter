# Agent notes

A Jest reporter that writes SonarQube's generic test execution XML. Read `CONTRIBUTING.md` first; its rules apply to agents too. Before anything to do with a release, read [`RELEASE.md`](RELEASE.md).

## Commands

- `npm run lint`: ESLint with type-aware typescript-eslint
- `npm test`: type check, build, unit and integration tests, all in Jest
- `npm run test:coverage`: the same with the 100% coverage gate; this is what CI runs
- `npm run test:integration`: only `integration/`

## Layout

- `src/index.ts`: entry, used both as a reporter and as a `testResultsProcessor`
- `src/options.ts`: options, environment variables, output path
- `src/report.ts`: Jest results to the SonarQube report
- `src/xml.ts`: XML writer and escaping
- `src/types.ts`: the parts of Jest's types that are read
- `integration/`: Jest tests that install the packed package and run it as a user would, including 2.x regressions
- `integration/sonarqube-server.ts`: the CI check that a real SonarQube Server imports the report
- `jest.config.ts`: reports this repository's tests through the built reporter; `jest.transform.ts` strips types with Node
- `lib/`: build output, not committed

## Two TypeScripts

`tsc` is TypeScript 7 (`@typescript/native`) and does the type check and build. The `typescript` package is aliased to TypeScript 6 because typescript-eslint cannot use 7 yet. Do not collapse the two until typescript-eslint supports TypeScript 7.

## Rules

- No runtime dependencies.
- Never write code comments. Name and structure code so it explains itself; only a directive a tool requires is allowed.
- Source runs directly under Node's type stripping: import with `.ts` extensions and use only erasable TypeScript syntax.
- SonarQube reads one status child per `testCase` and needs whole-millisecond durations.
- Ask before pushing, publishing or releasing.
