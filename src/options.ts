import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface Options {
  outputDirectory: string;
  outputName: string;
  outputFile?: string;
  uniqueOutputName: boolean;
  relativePaths: boolean;
  projectRoot?: string;
  reportTestSuiteErrors: boolean;
  noStackTrace: boolean;
}

/** What users may pass in: booleans can also be the strings "true" or "false". */
export type ReporterOptions = {
  [K in keyof Options]?: Options[K] extends boolean ? boolean | 'true' | 'false' : Options[K];
};

const PACKAGE_KEY = '@casualbot/jest-sonar-reporter';

const ENV_OPTIONS = {
  JEST_SONAR_OUTPUT_DIR: 'outputDirectory',
  JEST_SONAR_OUTPUT_NAME: 'outputName',
  JEST_SONAR_OUTPUT_FILE: 'outputFile',
  JEST_SONAR_UNIQUE_OUTPUT_NAME: 'uniqueOutputName',
  JEST_SONAR_RELATIVE_PATHS: 'relativePaths',
  JEST_SONAR_PROJECT_ROOT: 'projectRoot',
  JEST_SONAR_REPORT_TEST_SUITE_ERRORS: 'reportTestSuiteErrors',
  JEST_SONAR_NO_STACK_TRACE: 'noStackTrace',
} as const satisfies Record<string, keyof Options>;

function envOptions(): ReporterOptions {
  return Object.fromEntries(
    Object.entries(ENV_OPTIONS).flatMap(([variable, option]) => {
      const value = process.env[variable];
      return value ? [[option, value]] : [];
    }),
  );
}

/** Options under the package key of the nearest package.json at or above `directory`. */
function packageOptions(directory: string): ReporterOptions {
  const file = path.join(directory, 'package.json');
  if (existsSync(file)) {
    try {
      return JSON.parse(readFileSync(file, 'utf8'))?.[PACKAGE_KEY] ?? {};
    } catch (error) {
      console.warn(`Unable to read reporter options from ${file}: ${String(error)}`);
      return {};
    }
  }
  const parent = path.dirname(directory);
  return parent === directory ? {} : packageOptions(parent);
}

const isTrue = (value: unknown): boolean => String(value).toLowerCase() === 'true';

/** Precedence, lowest first: defaults, reporter options, package.json, environment. */
export function resolveOptions(reporterOptions: ReporterOptions = {}): Options {
  const merged = {
    outputDirectory: process.cwd(),
    outputName: 'jest-sonar.xml',
    ...reporterOptions,
    ...packageOptions(process.cwd()),
    ...envOptions(),
  };
  return {
    ...merged,
    uniqueOutputName: isTrue(merged.uniqueOutputName),
    relativePaths: isTrue(merged.relativePaths),
    reportTestSuiteErrors: isTrue(merged.reportTestSuiteErrors),
    noStackTrace: isTrue(merged.noStackTrace),
  };
}

export function resolveOutputPath(options: Options, rootDir: string): string {
  const fromRoot = (file: string) => file.replace(/^<rootDir>/, () => rootDir);
  if (options.outputFile) {
    return path.normalize(fromRoot(options.outputFile));
  }
  const name = options.uniqueOutputName ? `jest-sonar-reporter-${randomUUID()}.xml` : options.outputName;
  return path.join(fromRoot(options.outputDirectory), name);
}
