// One test per real bug from the 2.x line, named after its GitHub issue or pull request.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { reporter, createProject, removeProjects, runJest, readReport, statuses } = require('./helpers.cjs');

const root = path.resolve(__dirname, '..');
const manifest = require('../package.json');

afterAll(removeProjects);

const npm = (args, cwd) => {
  // npm sets `npm_execpath` for its scripts; running it through Node also works on Windows.
  const run = spawnSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, encoding: 'utf8' });
  expect([run.status, run.stderr]).toEqual([0, expect.any(String)]);
  return run.stdout;
};

it('#34, #26: skipped and todo tests carry the message SonarQube requires', () => {
  const project = createProject({
    'package.json': { jest: { transform: {}, reporters: [[reporter, { outputDirectory: 'coverage' }]] } },
    'skip.test.js': `
      it.skip('it.skip', () => {});
      xit('xit', () => {});
      it.todo('it.todo');
      describe.skip('describe.skip', () => { it('inside', () => {}); });
      it('runs', () => {});
    `,
  });

  runJest(project);

  const report = readReport(path.join(project, 'coverage', 'jest-sonar.xml'));
  expect(statuses(report)).toEqual({
    'it.skip': 'skipped',
    xit: 'skipped',
    'it.todo': 'skipped',
    'describe.skip inside': 'skipped',
    runs: 'passed',
  });
  expect(report[0].cases.filter((c) => c.status === 'skipped').map((c) => c.message)).toEqual(Array(4).fill('Test skipped'));
});

it('#27: a project without any package.json finishes and writes a report', () => {
  const project = createProject({ 'a.test.js': "it('a', () => {});" });

  const run = runJest(project, ['--rootDir=.', '--config={"transform":{}}', '--reporters=default', `--reporters=${reporter}`]);

  expect(run.status).toBe(0);
  expect(statuses(readReport(path.join(project, 'jest-sonar.xml')))).toEqual({ a: 'passed' });
});

describe('the published package', () => {
  let project;
  let files;

  beforeAll(() => {
    project = createProject({ 'package.json': { jest: { transform: {} } }, 'a.test.js': "it('a', () => {});" });
    const [packed] = JSON.parse(npm(['pack', '--json', '--ignore-scripts', `--pack-destination=${project}`], root));
    files = packed.files.map((file) => file.path);
    // The package has no dependencies, so this needs no network. Jest comes from this repository.
    npm(['install', '--offline', '--legacy-peer-deps', '--no-audit', '--no-fund', path.join(project, packed.filename)], project);
  });

  it('#22, #10: resolves by name as a reporter once installed', () => {
    const run = runJest(project, ['--reporters=default', '--reporters=@casualbot/jest-sonar-reporter']);

    expect(run.status).toBe(0);
    expect(statuses(readReport(path.join(project, 'jest-sonar.xml')))).toEqual({ a: 'passed' });
  });

  it('#5: holds only the build output and the standard files', () => {
    const unexpected = files.filter((file) => !/^(lib\/[\w-]+\.(js|d\.ts)|package\.json|README\.md|LICENSE)$/.test(file));

    expect(unexpected).toEqual([]);
  });
});

it('#6: every option and environment variable in the README takes effect', async () => {
  const { resolveOptions } = await import('../lib/options.js');
  const rows = [...fs.readFileSync(path.join(root, 'README.md'), 'utf8').matchAll(/^\| `(\w+)` \| `(JEST_SONAR_\w+)` \|/gm)];
  const defaults = resolveOptions();
  const sample = (option) => (typeof defaults[option] === 'boolean' ? true : 'documented');

  expect(rows).toHaveLength(8);
  for (const [, option, variable] of rows) {
    expect(resolveOptions({ [option]: sample(option) })[option]).toBe(sample(option));
    process.env[variable] = String(sample(option));
    expect(resolveOptions()[option]).toBe(sample(option));
    delete process.env[variable];
  }
});

it('#40, #46: ships no runtime dependency that could carry an advisory', () => {
  expect(manifest.dependencies ?? {}).toEqual({});
});
