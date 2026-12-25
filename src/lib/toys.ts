/** Only one toy of a page moves at a time: the last one that somebody started. */
const all = new Set<() => void>();

/** Takes how to pause a toy, and returns what it calls before it moves: it pauses the others. */
export function alone(pause: () => void) {
  all.add(pause);
  return () => {
    for (const other of all) if (other !== pause) other();
  };
}
