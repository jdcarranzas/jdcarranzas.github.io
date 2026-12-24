import { existsSync, readFileSync } from 'node:fs';

/** Commit of the build, read from .git without git: the build image has only HEAD and the refs. */
export function commitSha(gitDir = '.git'): string {
  const head = readFileSync(`${gitDir}/HEAD`, 'utf8').trim();
  if (!head.startsWith('ref: ')) return head;
  const ref = head.slice(5);
  if (existsSync(`${gitDir}/${ref}`)) return readFileSync(`${gitDir}/${ref}`, 'utf8').trim();
  const packed = readFileSync(`${gitDir}/packed-refs`, 'utf8');
  const line = packed.split('\n').find((entry) => entry.endsWith(` ${ref}`));
  if (!line) throw new Error(`Commit of ${ref} not found in ${gitDir}`);
  return line.split(' ')[0]!;
}
