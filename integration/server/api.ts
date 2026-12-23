import assert from 'node:assert/strict';
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { EXPECTED_MEASURES, FIXTURE_DIRECTORY, FIXTURE_PROJECT_KEY } from './expected.ts';

const SERVER = 'http://localhost:9000';
const DEFAULT_LOGIN_OF_A_DISPOSABLE_SERVER = `Basic ${btoa('admin:admin')}`;

async function request<T>(url: string, method = 'GET'): Promise<T> {
  const response = await fetch(new URL(url, SERVER), { method, headers: { authorization: DEFAULT_LOGIN_OF_A_DISPOSABLE_SERVER } });
  const body = await response.text();
  assert.ok(response.ok, `${method} ${url}: ${response.status} ${body}`);
  return JSON.parse(body) as T;
}

async function eventually<T>(what: string, attempt: () => Promise<T | undefined>): Promise<T> {
  for (let remaining = 100; remaining > 0; remaining -= 1) {
    const result = await attempt().catch(() => undefined);
    if (result !== undefined) return result;
    await sleep(3000);
  }
  throw new Error(`timed out waiting for ${what}`);
}

async function createScannerToken(): Promise<void> {
  await eventually('the server to start', async () => {
    const { status } = await request<{ status: string }>('api/system/status');
    return status === 'UP' ? status : undefined;
  });
  const { token } = await request<{ token: string }>('api/user_tokens/generate?name=ci', 'POST');
  console.log(`::add-mask::${token}`);
  appendFileSync(process.env['GITHUB_OUTPUT']!, `token=${token}\n`);
}

async function verifyImportedMeasures(): Promise<void> {
  const taskFile = readFileSync(path.join(FIXTURE_DIRECTORY, '.scannerwork', 'report-task.txt'), 'utf8');
  const taskUrl = /^ceTaskUrl=(.+)$/m.exec(taskFile)![1]!;
  const status = await eventually('the server to process the analysis', async () => {
    const { task } = await request<{ task: { status: string } }>(taskUrl);
    return ['PENDING', 'IN_PROGRESS'].includes(task.status) ? undefined : task.status;
  });
  assert.equal(status, 'SUCCESS');

  const { component } = await request<{ component: { measures: { metric: string; value: string }[] } }>(
    `api/measures/component?component=${FIXTURE_PROJECT_KEY}&metricKeys=${Object.keys(EXPECTED_MEASURES).join(',')}`,
  );
  const imported = Object.fromEntries(component.measures.map(({ metric, value }) => [metric, value]));
  console.log('Imported by SonarQube Server:', imported);
  assert.deepEqual(imported, EXPECTED_MEASURES);
}

const commands: Record<string, () => Promise<void>> = { token: createScannerToken, verify: verifyImportedMeasures };

await commands[process.argv[2]!]!();
