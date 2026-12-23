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

type AsReporter = new (globalConfig: GlobalConfig, options?: ReporterOptions) => RunReporter;
type AsTestResultsProcessor = (results: AggregatedResult) => AggregatedResult;

export type JestSonarReporterConstructor = AsReporter & AsTestResultsProcessor;

function reporterOrResultsProcessor(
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

const JestSonarReporter = reporterOrResultsProcessor as unknown as JestSonarReporterConstructor;

export default JestSonarReporter;
export { JestSonarReporter as 'module.exports' };
