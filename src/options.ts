import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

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

type BooleanOrBooleanString = boolean | 'true' | 'false';

export type ReporterOptions = {
  [K in keyof Options]?: Options[K] extends boolean ? BooleanOrBooleanString : Options[K];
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

function nearestPackageJsonOptions(): ReporterOptions {
  try {
    const file = findPackageJSON('./', pathToFileURL(`${process.cwd()}${path.sep}`));
    const foundAPackageJsonRatherThanADirectory = file?.endsWith('package.json');
    if (!file || !foundAPackageJsonRatherThanADirectory) {
      return {};
    }
    const manifest = JSON.parse(readFileSync(file, 'utf8')) as { [PACKAGE_KEY]?: ReporterOptions } | null;
    return manifest?.[PACKAGE_KEY] ?? {};
  } catch (error) {
    console.warn(`Unable to read reporter options from package.json: ${String(error)}`);
    return {};
  }
}

const isTrue = (value: unknown): boolean => String(value).toLowerCase() === 'true';

export function resolveOptions(reporterOptions: ReporterOptions = {}): Options {
  const mergedLowestPrecedenceFirst = {
    outputDirectory: process.cwd(),
    outputName: 'jest-sonar.xml',
    ...reporterOptions,
    ...nearestPackageJsonOptions(),
    ...envOptions(),
  };
  return {
    ...mergedLowestPrecedenceFirst,
    uniqueOutputName: isTrue(mergedLowestPrecedenceFirst.uniqueOutputName),
    relativePaths: isTrue(mergedLowestPrecedenceFirst.relativePaths),
    reportTestSuiteErrors: isTrue(mergedLowestPrecedenceFirst.reportTestSuiteErrors),
    noStackTrace: isTrue(mergedLowestPrecedenceFirst.noStackTrace),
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
