/** The next one that is not hidden, going round, or -1 if there is none. */
export function nextShown(hidden: boolean[], from: number, by: 1 | -1): number {
  const n = hidden.length;
  for (let k = 0; k < n; k++) {
    const i = (((from + k * by) % n) + n) % n;
    if (!hidden[i]) return i;
  }
  return -1;
}

/**
 * A list of projects that shares its section with DotToy and Arrows. On wide screens the section follows the row under
 * the mouse or with the focus; on narrow ones, CSS shows only the row with `on`, and the arrows move through them.
 * Returns what to call after hiding rows.
 */
export function browse(section: HTMLElement, onShow?: (index: number) => void) {
  const rows = [...section.querySelectorAll('li')];
  const toy = section.querySelector<HTMLElement>('.dot-toy')!;
  const arrows = section.querySelector<HTMLElement>('.arrows')!;
  const peek = arrows.querySelector('.peek')!;
  const live = arrows.querySelector('[aria-live]')!;
  let at = 0;

  const near = (from: number, by: 1 | -1) =>
    nextShown(
      rows.map((row) => Boolean(row.hidden)),
      from,
      by,
    );
  function show(index: number) {
    if (index < 0) return;
    at = index;
    rows.forEach((row, i) => row.classList.toggle('on', i === at));
    toy.dataset['toy'] = rows[at]!.dataset['id']!;
    const after = near(at + 1, 1);
    arrows.hidden = after === at;
    peek.textContent = rows[after]!.dataset['figure']!;
    onShow?.(at);
  }

  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', ({ pointerType }) => {
      if (pointerType === 'mouse') show(i);
    });
    row.addEventListener('focusin', () => show(i));
  });
  for (const button of arrows.querySelectorAll('button'))
    button.addEventListener('click', () => {
      const by = button.dataset['by'] === '1' ? 1 : -1;
      show(near(at + by, by));
      live.textContent = rows[at]!.querySelector('h2, h3')!.textContent;
    });
  return () => show(near(rows[at]!.hidden ? 0 : at, 1));
}
