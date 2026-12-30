import {
  END,
  LAST_YEAR,
  START,
  activeAt,
  clamp,
  courses,
  degrees,
  jobs,
  milestones,
  monthOf,
  type Study,
} from './timeline';

const PAD = 18;
const YEARS = LAST_YEAR + 1 - START;
/** The board draws 240 px; a phone has less. */
const FULL = 240;
const FONT = '"JetBrains Mono Variable", ui-monospace, monospace';

export interface Chart {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  density: number;
}
type Colors = Record<'ink' | 'accent' | 'accentText' | 'muted' | 'line' | 'surface' | 'bg', string>;

const xOf = (date: number, width: number) => PAD + ((date - START) / YEARS) * (width - 2 * PAD);
export const dateAt = (x: number, width: number) =>
  clamp(START + ((x - PAD) / (width - 2 * PAD)) * YEARS);

/** As many years as fit: the last one is always there. */
export const yearsFor = (width: number) => {
  const every = Math.ceil(34 / ((width - 2 * PAD) / YEARS));
  return Array.from({ length: YEARS }, (_, i) => LAST_YEAR - i).filter(
    (year) => (LAST_YEAR - year) % every === 0,
  );
};

function drawWave({ context, width, height }: Chart, date: number, colors: Colors, axis: number) {
  const scale = height / FULL;
  const phase = ((date - START) / (END - START)) * Math.PI * 7;
  const wave = (x: number) =>
    axis -
    74 *
      scale *
      (0.55 + 0.45 * Math.sin((x / width) * Math.PI)) *
      Math.sin((2 * Math.PI * x) / 190 - phase);
  const now = xOf(date, width);

  context.strokeStyle = colors.line;
  context.lineWidth = 1;
  for (let row = 0; row < 6; row++) {
    const y = Math.round((28 + 36 * row) * scale) + 0.5;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  context.strokeStyle = colors.muted;
  context.globalAlpha = 0.35;
  context.beginPath();
  for (let x = 0; x <= width; x += 3) context.lineTo(x, wave(x));
  context.stroke();

  context.strokeStyle = context.fillStyle = colors.ink;
  for (let x = PAD; x <= now; x += 13) {
    const near = Math.max(0, 1 - (now - x) / 260);
    context.globalAlpha = 0.25 + 0.55 * near;
    context.beginPath();
    context.moveTo(x, axis);
    context.lineTo(x, wave(x));
    context.stroke();
    context.beginPath();
    context.arc(x, wave(x), 1.8 + near, 0, 2 * Math.PI);
    context.fill();
  }
  context.globalAlpha = 1;
  return wave(now);
}

function drawBar(
  { context, width }: Chart,
  date: number,
  colors: Colors,
  bar: Pick<Study, 'from' | 'to' | 'tone'>,
  y: number,
  thickness: number,
) {
  const left = xOf(bar.from, width);
  const right = xOf(bar.to, width);
  context.strokeStyle = colors.line;
  context.strokeRect(left + 0.5, y + 0.5, right - left - 1, thickness - 1);
  const end = Math.min(right, xOf(date, width));
  if (end <= left) return;
  context.fillStyle = activeAt(bar, date) ? colors.accent : colors[bar.tone];
  context.fillRect(left, y, end - left, thickness);
}

function drawBars(chart: Chart, date: number, colors: Colors, axis: number) {
  for (const degree of degrees) drawBar(chart, date, colors, degree, axis - 16, 9);
  for (const job of jobs) drawBar(chart, date, colors, job, axis + 2, 9);
  for (const course of courses) {
    // Two courses with the same dates share the height of one.
    const twins = courses.filter(({ from }) => from === course.from);
    const shift = 4 * twins.indexOf(course);
    drawBar(chart, date, colors, course, axis - 34 + shift, twins.length > 1 ? 3 : 7);
  }
}

function drawTexts(chart: Chart, date: number, colors: Colors, axis: number) {
  const { context, width, height } = chart;
  const narrow = width < 600;
  context.font = `${narrow ? 11 : 10}px ${FONT}`;
  context.textAlign = 'center';
  for (const year of yearsFor(width)) {
    context.fillStyle = year <= date ? colors.ink : colors.muted;
    context.globalAlpha = year <= date ? 1 : 0.6;
    context.fillText(String(year), xOf(year + 0.5, width), height - 6);
  }
  context.globalAlpha = 1;

  // A halo in the color of the page keeps the names readable over the wave.
  const write = (text: string, x: number, y: number) => {
    context.lineWidth = 4;
    context.lineJoin = 'round';
    context.strokeStyle = colors.bg;
    context.strokeText(text, x, y);
    context.fillText(text, x, y);
  };
  context.textAlign = 'left';
  context.fillStyle = colors.muted;
  write('COURSES', 0, axis - 38);
  write('STUDY', 0, axis - 20);
  write('WORK', 0, axis + 24);

  // They would cover the chart of a phone, where the detail right below says them.
  if (narrow) return;
  context.fillStyle = colors.accentText;
  const active = courses.filter((course) => activeAt(course, date));
  active.forEach((course, i) => {
    const left = xOf(course.from, width);
    const atRight = left > width - 300;
    context.textAlign = atRight ? 'right' : 'left';
    write(
      course.short!,
      atRight ? xOf(course.to, width) : left,
      axis - 40 - (active.length - 1 - i) * 12,
    );
  });
}

function drawNow({ context, width, height }: Chart, date: number, colors: Colors, y: number) {
  const x = xOf(date, width);
  for (const { from } of milestones) {
    context.fillStyle = from <= date ? colors.ink : colors.muted;
    context.fillRect(xOf(from, width) - 3, height - 30, 6, 6);
  }
  context.strokeStyle = context.fillStyle = colors.accent;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(x, 14);
  context.lineTo(x, height - 22);
  context.stroke();
  context.beginPath();
  context.arc(x, y, 4.5, 0, 2 * Math.PI);
  context.fill();
  const atRight = x > width - 80;
  context.font = `11px ${FONT}`;
  context.fillStyle = colors.accentText;
  context.textAlign = atRight ? 'right' : 'left';
  context.fillText(monthOf(date).toUpperCase(), x + (atRight ? -8 : 8), 22);
}

export function drawChart(chart: Chart, date: number) {
  const { context, width, height, density } = chart;
  const style = getComputedStyle(context.canvas);
  const token = (name: string) => style.getPropertyValue(`--${name}`).trim();
  const colors: Colors = {
    ink: style.color,
    accent: token('accent'),
    accentText: token('acc-text'),
    muted: token('muted'),
    line: token('line'),
    surface: token('surface'),
    bg: token('bg'),
  };
  const axis = Math.round((118 * height) / FULL);
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
  const y = drawWave(chart, date, colors, axis);
  drawBars(chart, date, colors, axis);
  drawTexts(chart, date, colors, axis);
  drawNow(chart, date, colors, y);
}
