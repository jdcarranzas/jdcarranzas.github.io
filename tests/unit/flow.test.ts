import { expect, test } from 'vitest';
import loop from '../../src/data/loop.json';
import {
  Flow,
  cases,
  missedAt,
  misses,
  returnSpot,
  stations,
  stopOf,
  topPaint,
  wallPaint,
} from '../../src/lib/flow';

const names = stations.map(({ name }) => name);
/** Lets it run, and says each station it goes into. */
function run(flow: Flow, until: () => boolean) {
  const visited: string[] = [];
  for (let i = 0; i < 100_000 && !until(); i++) {
    if (flow.moves) flow.step(16);
    else flow.next();
    const name = names[flow.station]!;
    if (!flow.done && visited.at(-1) !== name) visited.push(name);
  }
  return visited;
}

test.each([
  ['tests that can’t fail · planted', 'reviewer'],
  ['a deadline nobody asked to change · planted', 'harness'],
  ['a forbidden import · planted', 'pipeline'],
  ['a win that wasn’t', 'me'],
  ['a good patch', null],
])('%s stops at %s', (name, stop) => {
  const one = cases.findIndex((item) => item.name === name);
  const flow = new Flow();
  flow.send(one);
  const end = stop ? names.indexOf(stop) : 5;
  expect(run(flow, () => flow.done)).toEqual(names.slice(0, end + 1));
  expect(flow.stateOf(end)).toBe(stop ? 'halt' : 'good');
  for (let k = 0; k < 6; k++)
    if (k !== end) expect(flow.stateOf(k), names[k]).toBe(k < end ? 'seen' : 'missed');
  // A rejected change goes back to the builder; a merged one gives way to the next.
  run(flow, () => flow.back || flow.one !== one);
  expect(flow.back).toBe(stop !== null);
  if (stop) expect(flow.stateOf(1)).toBe('again');
  run(flow, () => flow.one !== one);
  expect(flow.one).toBe((one + 1) % 5);
});

test('every station that a case does not reach has its reason', () => {
  expect(misses).toHaveLength(6);
  for (const { one, station } of misses) {
    expect(station).toBeGreaterThan(stopOf(one));
    expect(missedAt(one, station)).toMatch(
      /^This change never reaches (me|the \w+)\. The \w+ stops it first/,
    );
  }
});

test('a station can be opened: the change goes there, or stays if it never got to it', () => {
  const flow = new Flow();
  flow.visit(5);
  expect([flow.moves, flow.done, flow.shown, flow.stateOf(5)]).toEqual([false, true, 5, 'missed']);
  flow.visit(2);
  expect(flow.moves).toBe(true);
  while (flow.moves) flow.step(16);
  expect([flow.at, flow.done, flow.playing]).toEqual([3, false, false]);
  flow.play();
  expect(flow.open).toBeNull();
  expect(run(flow, () => flow.done)).toEqual(['pipeline', 'reviewer']);
});

test('pause stops it halfway, and play goes on from there', () => {
  const flow = new Flow();
  flow.send(0);
  flow.step(300);
  const { at } = flow;
  expect(at).toBeGreaterThan(0);
  flow.pause();
  flow.step(5000);
  expect(flow.at).toBe(at);
  flow.play();
  flow.step(16);
  expect(flow.at).toBeGreaterThan(at);
});

test('with reduced motion each case is already at its end', () => {
  const flow = new Flow(true);
  cases.forEach((_, one) => {
    flow.send(one);
    expect([flow.at, flow.done, flow.moves]).toEqual([Math.min(5, stopOf(one)) + 1, true, false]);
  });
  flow.visit(0);
  expect(flow.at).toBe(1);
});

test('the paint follows the change, and the way back ends at the builder', () => {
  const flow = new Flow();
  loop.walls.forEach(({ station, widths }, wall) => {
    flow.at = station;
    expect(wallPaint(flow, wall)).toBe(0);
    flow.at = station + 1;
    expect(topPaint(flow, station)).toBe(loop.lengths[station]);
    // The lengths of the canvas are rounded: a wall may end a hair before its last width.
    expect(wallPaint(flow, wall) / widths.at(-1)!).toBeGreaterThan(0.95);
  });
  for (const one of [0, 1, 2, 3]) {
    flow.one = one;
    flow.returning = 1;
    const { x, y } = returnSpot(flow)!;
    expect(x).toBeCloseTo(68.9, 0);
    expect(y).toBeCloseTo(187.2, 0);
  }
});
