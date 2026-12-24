import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, expect, test } from 'vitest';
import { commitSha } from '../../src/lib/build-info';

const SHA = 'a'.repeat(40);
let git: string;

beforeEach(() => {
  git = mkdtempSync(join(tmpdir(), 'git-'));
  return () => rmSync(git, { recursive: true });
});

test('reads a detached HEAD, a loose ref and a packed ref', () => {
  writeFileSync(join(git, 'HEAD'), `${SHA}\n`);
  expect(commitSha(git)).toBe(SHA);

  writeFileSync(join(git, 'HEAD'), 'ref: refs/heads/main\n');
  writeFileSync(
    join(git, 'packed-refs'),
    `# pack-refs\n${'b'.repeat(40)} refs/heads/x/main\n${SHA} refs/heads/main\n`,
  );
  expect(commitSha(git)).toBe(SHA);

  mkdirSync(join(git, 'refs/heads'), { recursive: true });
  writeFileSync(join(git, 'refs/heads/main'), `${'c'.repeat(40)}\n`);
  expect(commitSha(git)).toBe('c'.repeat(40));
});
