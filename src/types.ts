// The parts of Jest's types the reporter reads. Declared here so the package needs no dependencies.
export interface AssertionResult {
  title: string;
  fullName: string;
  status: string;
  duration?: number | null | undefined;
  failureMessages: string[];
}

export interface TestResult {
  testFilePath: string;
  testResults: AssertionResult[];
  failureMessage?: string | null | undefined;
  testExecError?: unknown;
}

export interface AggregatedResult {
  testResults: TestResult[];
}

export interface GlobalConfig {
  rootDir: string;
}
