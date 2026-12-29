/** Behavior of every slider of the site: free while dragged, on a valid value when released. */
export interface Range {
  min: number;
  max: number;
  /** Distance between valid values, counted from `min`. */
  step: number;
  /** Distance that Page Up and Page Down cover. */
  page: number;
}

const SETTLE = 180;
const clamp = (value: number, { min, max }: Range) => Math.min(max, Math.max(min, value));

export const nearest = (value: number, range: Range) =>
  clamp(range.min + Math.round((value - range.min) / range.step) * range.step, range);

/** Where a key leads from a valid value, or undefined if the slider does not use it. */
export function keyTarget(key: string, from: number, range: Range): number | undefined {
  const { min, max, step, page } = range;
  const to: Record<string, number> = {
    ArrowRight: from + step,
    ArrowUp: from + step,
    ArrowLeft: from - step,
    ArrowDown: from - step,
    PageUp: from + page,
    PageDown: from - page,
    Home: min,
    End: max,
  };
  return Object.hasOwn(to, key) ? clamp(to[key]!, range) : undefined;
}

/** Position on the way between two values, some milliseconds after leaving. */
export const settle = (from: number, to: number, ms: number) =>
  ms >= SETTLE ? to : from + (to - from) * (1 - (1 - ms / SETTLE) ** 3);

/** Joins an `<input>` of Slider.astro to its toy. `move` hears every position that comes from a person, exact and not rounded. */
export class Slider {
  value: number;
  private frame = 0;
  private goal: number | null = null;
  private dragged = false;

  constructor(
    private input: HTMLInputElement,
    private describe: (valid: number) => string,
    private move: (value: number) => void,
  ) {
    this.value = input.valueAsNumber;
    input.addEventListener('input', () => {
      this.stop();
      this.dragged = true;
      this.go(input.valueAsNumber);
    });
    // Browsers differ in which one they send when the finger leaves.
    for (const release of ['change', 'pointerup', 'touchend'])
      input.addEventListener(release, () => {
        if (!this.dragged) return;
        this.dragged = false;
        this.glide(nearest(this.value, this.range));
      });
    input.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const to = keyTarget(event.key, this.target, this.range);
      if (to === undefined) return;
      event.preventDefault();
      this.glide(to);
    });
  }

  get range(): Range {
    const { min, max, dataset } = this.input;
    return {
      min: Number(min),
      max: Number(max),
      step: Number(dataset['step']),
      page: Number(dataset['page']),
    };
  }

  /** The valid value where it is, or where it is going. */
  get target() {
    return this.goal ?? nearest(this.value, this.range);
  }

  /** Moves the thumb without telling the toy: for the toy that plays by itself. */
  place(value: number) {
    this.value = value;
    this.input.value = String(value);
    const { min, max } = this.range;
    this.input.style.setProperty('--fill', String((value - min) / (max - min)));
    const text = this.describe(nearest(value, this.range));
    if (this.input.getAttribute('aria-valuetext') !== text)
      this.input.setAttribute('aria-valuetext', text);
  }

  /** Goes to a valid value like a released thumb. Buttons use it too. */
  glide(to: number, done?: () => void) {
    this.stop();
    const from = this.value;
    const start = performance.now();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.goal = to;
    const step = () => {
      const value = still ? to : settle(from, to, performance.now() - start);
      this.go(value);
      if (value !== to) {
        this.frame = requestAnimationFrame(step);
        return;
      }
      this.goal = null;
      done?.();
    };
    step();
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.goal = null;
  }

  private go(value: number) {
    this.place(value);
    this.move(value);
  }
}
