import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { beforeEach, expect, test } from 'vitest';

const script = resolve('scripts/private-names.sh');
const NAME = 'Acme Corp';
let repo: string;

const git = (...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    cwd: repo,
    encoding: 'utf8',
  }).trim();

const commit = (file: string, text: string, message: string) => {
  writeFileSync(join(repo, file), text);
  git('add', '-A');
  git('commit', '-qm', message);
  return git('rev-parse', '--short=12', 'HEAD');
};

const run = (env: Record<string, string> = { PRIVATE_NAMES: `Other\r\n\r\n${NAME}\r\n` }) => {
  const { status, stdout, stderr } = spawnSync('bash', [script], {
    cwd: repo,
    encoding: 'utf8',
    env: { PATH: process.env['PATH'], ...env },
  });
  const output = stdout + stderr;
  expect(output.toLowerCase()).not.toContain(NAME.toLowerCase());
  return { status, output };
};

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'names-'));
  git('init', '-q');
  commit('a.txt', 'clean', 'first');
  return () => rmSync(repo, { recursive: true });
});

test('passes on a clean repo', () => {
  expect(run().status).toBe(0);
});

test('names the file, in any letter case', () => {
  writeFileSync(join(repo, 'b.txt'), 'made for ACME corp');
  const { status, output } = run();
  expect(status).toBe(1);
  expect(output).toContain('b.txt');
});

test('finds a name that a later commit removed', () => {
  const sha = commit('a.txt', `made for ${NAME}`, 'second');
  commit('a.txt', 'clean', 'third');
  const { status, output } = run();
  expect(status).toBe(1);
  expect(output).toContain(sha);
});

test('finds a name in a commit message', () => {
  const sha = commit('a.txt', 'still clean', `work for ${NAME}`);
  const { status, output } = run();
  expect(status).toBe(1);
  expect(output).toContain(sha);
});

test('does not print a path that contains the name', () => {
  const sha = commit(`${NAME}.txt`, 'clean', 'second');
  const { status, output } = run();
  expect(status).toBe(1);
  expect(output).toContain(sha);
});

test('without a list, fails on main and warns elsewhere', () => {
  expect(run({ GITHUB_REF: 'refs/heads/main' }).status).toBe(1);
  expect(run({ GITHUB_REF: 'refs/pull/1/merge' })).toMatchObject({
    status: 0,
    output: expect.stringContaining('warning'),
  });
});
