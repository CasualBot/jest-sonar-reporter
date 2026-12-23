import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { resolveOptions, resolveOutputPath, type ReporterOptions } from './options.ts';
import { buildReport } from './report.ts';
import type { AggregatedResult, GlobalConfig } from './types.ts';

export type { Options, ReporterOptions } from './options.ts';
export type * from './types.ts';

function writeReport(results: AggregatedResult, reporterOptions: ReporterOptions | undefined, rootDir: string): void {
  const options = resolveOptions(reporterOptions);
  const outputPath = resolveOutputPath(options, rootDir);
  mkdirSync(path.dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, buildReport(results, options));
}

interface RunReporter {
  onRunComplete(contexts: unknown, results: AggregatedResult): void;
}

export interface JestSonarReporterConstructor {
  /** As a `reporters` entry. */
  new (globalConfig: GlobalConfig, options?: ReporterOptions): RunReporter;
  /** As a `testResultsProcessor`. */
  (results: AggregatedResult): AggregatedResult;
}

// A plain function because Jest calls it with `new` as a reporter and without as a results processor.
function reporter(
  this: RunReporter,
  input: GlobalConfig | AggregatedResult,
  reporterOptions?: ReporterOptions,
): AggregatedResult | undefined {
  if ('testResults' in input) {
    writeReport(input, undefined, process.cwd());
    return input;
  }
  this.onRunComplete = (_contexts, results) => writeReport(results, reporterOptions, input.rootDir);
  return undefined;
}

// TypeScript cannot express one function that is both constructible and callable.
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const JestSonarReporter = reporter as unknown as JestSonarReporterConstructor;

export default JestSonarReporter;
// `require()` of this package returns the reporter itself, as it did in 2.x.
export { JestSonarReporter as 'module.exports' };
