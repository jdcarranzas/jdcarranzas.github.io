import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import siembra from '../../src/data/siembra-futuro.json';
import {
  Trip,
  brokenBy,
  narrowStops,
  pieceOf,
  scenarioOf,
  wideStops,
  type Choice,
  type SystemMap,
} from '../../src/lib/system-map';

const maps = globSync('src/data/*.json').flatMap((file) => {
  const { map } = JSON.parse(readFileSync(file, 'utf8')) as { map?: SystemMap };
  return map ? [{ file, map }] : [];
});
/** Every combination of the buttons. */
const choices = ({ rows }: SystemMap) =>
  rows.reduce<Choice[]>(
    (all, { key, options }) =>
      all.flatMap((choice) => options.map(({ value }) => ({ ...choice, [key]: value }))),
    [{}],
  );

test.each(maps)('$file: every route uses pieces that exist, along the lines', ({ map }) => {
  const ids = map.pieces.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toContain(map.opened);
  for (const { piece } of Object.values(map.points)) if (piece) expect(ids).toContain(piece);
  for (const { route, hold = {}, story } of map.scenarios) {
    expect(story).not.toBe('');
    for (const step of route) expect([...ids, ...Object.keys(map.points)]).toContain(step);
    for (const piece of Object.keys(hold))
      expect(route.map((step) => pieceOf(map, step))).toContain(piece);
    expect(pieceOf(map, route[0]!)).toBeDefined();
    const stops = wideStops(map, route);
    stops.slice(1).forEach(({ at: [x, y] }, i) => {
      const [fromX, fromY] = stops[i]!.at;
      expect(x === fromX || y === fromY, `${route[i]} → ${route[i + 1]} is straight`).toBe(true);
    });
  }
});

test.each(maps)('$file: every piece has its reason and its source', ({ map }) => {
  for (const { id, why } of map.pieces)
    for (const [part, text] of Object.entries(why))
      expect(text.trim(), `${id} ${part}`).not.toBe('');
});

test.each(maps)('$file: every choice has a route', ({ map }) => {
  for (const choice of [...choices(map), map.start]) {
    expect(scenarioOf(map, choice), JSON.stringify(choice)).toBeGreaterThanOrEqual(0);
    for (const piece of brokenBy(map, choice).keys())
      expect(map.pieces.map(({ id }) => id)).toContain(piece);
  }
});

const map: SystemMap = siembra.map as unknown as SystemMap;
const visited = (choice: Choice) =>
  map.scenarios[scenarioOf(map, choice)]!.route.flatMap((step) => pieceOf(map, step) ?? []);

test('Siembra Futuro: three requests, four cases of the AI and the database up or down', () => {
  expect(map.rows.map(({ options }) => options.length)).toEqual([3, 4, 2]);
  for (const ai of ['quotes', 'changes', 'slow', 'no-key']) {
    const timeline = visited({ request: 'timeline', ai, database: 'up' });
    expect(timeline).toContain('rules');
    expect(timeline).not.toContain('explainer');
    expect(timeline).not.toContain('gemini');
    const explain = visited({ request: 'explain', ai, database: 'up' });
    expect(explain).toContain('explainer');
    expect(explain.includes('gemini')).toBe(ai !== 'no-key');
    expect(explain.at(-1), 'it still answers').toBe('browser');
    for (const request of ['timeline', 'schools', 'explain']) {
      const down = { request, ai, database: 'down' };
      expect(visited(down)).toEqual(['browser', 'api', 'profile', 'db', 'api', 'browser']);
      expect(map.scenarios[scenarioOf(map, down)]!.story).toContain('ends in an error');
    }
  }
});

test('the request keeps its speed around corners, waits where told and enters in order', () => {
  const stops = [
    { at: [0, 0] as const, piece: 'a' },
    { at: [43, 0] as const },
    { at: [43, 43] as const, piece: 'b' },
    { at: [43, 86] as const, piece: 'c' },
  ];
  const trip = new Trip(stops, { b: 0.5 });
  expect(trip.step(0.15)).toEqual([]);
  expect(trip.at[0]).toBe(43);
  expect(trip.at[1]).toBeCloseTo(21.5);
  expect(trip.step(0.05 + 1e-9)).toEqual(['b']);
  expect(trip.step(0.4)).toEqual([]);
  expect(trip.at).toEqual([43, 43]);
  expect(trip.step(0.2 + 1e-6)).toEqual(['c']);
  expect(trip.done).toBe(true);
  expect(trip.at).toEqual([43, 86]);
});

test('the narrow drawing goes through the same pieces', () => {
  for (const { route } of map.scenarios) {
    const pieces = (stops: { piece?: string | undefined }[]) =>
      stops.flatMap(({ piece }) => piece ?? []).filter((id, i, all) => id !== all[i - 1]);
    const center = (id: string) =>
      [50, map.pieces.findIndex((piece) => piece.id === id) * 60] as const;
    expect(pieces(narrowStops(map, route, 100, center))).toEqual(pieces(wideStops(map, route)));
  }
});
