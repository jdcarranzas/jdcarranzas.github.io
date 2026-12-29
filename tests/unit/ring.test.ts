import { expect, test } from 'vitest';
import { Flow, stations, stopOf } from '../../src/lib/flow';
import { HEIGHT, WIDTH, draw, spotOf } from '../../src/lib/ring';

test('the standing loop draws the six stations, inside its box', () => {
  const drawing = draw();
  expect(drawing).not.toContain('NaN');
  for (const [i] of stations.entries()) {
    const outline = drawing.match(
      new RegExp(`<path class="top" data-station="${i}" d="([^"]+)Z"`),
    )![1]!;
    for (const point of outline.slice(1).split('L')) {
      const [x, y] = point.split(' ').map(Number);
      expect(x! >= 0 && x! <= WIDTH && y! >= 0 && y! <= HEIGHT, point).toBe(true);
    }
  }
});

test('the change goes around the loop without jumps, and a rejected one ends at the builder', () => {
  const flow = new Flow();
  let last: { x: number; y: number } | null = null;
  const follow = () => {
    const spot = spotOf(flow);
    if (last) expect(Math.hypot(spot.x - last.x, spot.y - last.y)).toBeLessThan(12);
    last = spot;
  };
  for (flow.at = 0; flow.at < 6; flow.at += 0.05) follow();

  flow.at = 1.5;
  const { x, y } = spotOf(flow);
  for (const one of [0, 1, 2, 3]) {
    flow.one = one;
    flow.at = stopOf(one) + 1;
    last = null;
    for (let gone = 0; gone <= 1; gone += 0.01) {
      flow.returning = gone;
      follow();
    }
    flow.returning = 1;
    expect(spotOf(flow).x).toBeCloseTo(x, 5);
    expect(spotOf(flow).y).toBeCloseTo(y, 5);
    flow.returning = null;
  }
});
