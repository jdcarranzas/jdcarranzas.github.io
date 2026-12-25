/** Writes a text only if it changes: WebKit drops the click on a button whose text is written again while it is pressed. */
export function write(e: Element, text: string | null) {
  if (e.textContent !== text) e.textContent = text;
}

/** Only one toy of a page moves at a time: the last one that somebody started. */
const all = new Set<() => void>();

/** Takes how to pause a toy, and returns what it calls before it moves: it pauses the others. */
export function alone(pause: () => void) {
  all.add(pause);
  return () => {
    for (const other of all) if (other !== pause) other();
  };
}

/**
 * A toy that goes to its next state by itself while its area is on screen, until somebody chooses (`hold`).
 * With `after`, it waits until that other toy leaves the screen, or until somebody presses play.
 */
export function cycle(toy: {
  play: HTMLElement;
  area: Element;
  every: number;
  next: () => void;
  after?: Element;
}) {
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let started = !toy.after;
  let otherOnScreen = true;
  let onScreen = false;
  let timer = 0;
  const moves = () => !paused && (started || !otherOnScreen);
  function go() {
    clearInterval(timer);
    toy.play.textContent = moves() ? 'pause' : 'play';
    if (moves() && onScreen) timer = window.setInterval(toy.next, toy.every);
  }
  function hold() {
    paused = true;
    go();
  }
  const begin = alone(hold);
  toy.play.addEventListener('click', () => {
    if (moves()) return hold();
    begin();
    started = true;
    paused = false;
    toy.next();
    go();
  });
  const watch = (area: Element, seen: (is: boolean) => void) =>
    new IntersectionObserver(
      (entries) => {
        seen(entries.at(-1)!.isIntersecting);
        go();
      },
      { rootMargin: '-70px 0px -90px' },
    ).observe(area);
  watch(toy.area, (is) => (onScreen = is));
  if (toy.after) watch(toy.after, (is) => (otherOnScreen = is));
  return { hold };
}
