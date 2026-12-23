# Agent notes

A Jest reporter that writes SonarQube's generic test execution XML. Read `CONTRIBUTING.md` first; its rules apply to agents too.

## Commands

- `npm run lint`: ESLint with type-aware typescript-eslint
- `npm test`: type check, build, unit and integration tests
- `npm run test:integration`: Jest runs against the built package; this run writes its own report with the reporter
- `npm run test:coverage`: type check, build and unit tests with the 100% coverage gate; run `npm run test:integration` as well

## Layout

- `src/index.ts`: entry, used both as a reporter and as a `testResultsProcessor`
- `src/options.ts`: options, environment variables, output path
- `src/report.ts`: Jest results to the SonarQube report
- `src/xml.ts`: XML writer and escaping
- `src/types.ts`: the parts of Jest's types that are read
- `integration/`: Jest tests of the built package, including 2.x regressions
- `lib/`: build output, not committed

## Two TypeScripts

`tsc` is TypeScript 7 (`@typescript/native`) and does the type check and build. The `typescript` package is aliased to TypeScript 6 because typescript-eslint cannot use 7 yet. Do not collapse the two until typescript-eslint supports TypeScript 7.

## Rules

- No runtime dependencies.
- Source runs directly under Node's type stripping: import with `.ts` extensions and use only erasable TypeScript syntax.
- SonarQube reads one status child per `testCase` and needs whole-millisecond durations.
- Ask before pushing, publishing or releasing.
