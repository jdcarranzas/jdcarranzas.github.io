/** Pieces of a plot whose height is fixed and whose width is free: the SVG stretches and the labels are HTML, so text never shrinks. Styles in plot.css. */
const round = (value: number) => Math.round(value * 100) / 100;

export const line = (points: number[][]) =>
  'M' + points.map((point) => point.map(round).join(' ')).join('L');

export const svg = (width: number, height: number, content: string) =>
  `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">${content}</svg>`;

/** `x` goes from 0 to 1 over the drawing. */
export const label = (kind: string, x: number, y: number, text: string) =>
  `<span class="${kind}" style="--x:${round(x * 100) / 100};top:${round(y)}px">${text}</span>`;
