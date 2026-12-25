import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { HEIGHT, Ride, faultsOf, linePaths, press } from '../../src/lib/line-map';
import { pieceOf, scenarioOf, type SystemMap } from '../../src/lib/system-map';

const maps = globSync('src/data/*.json').flatMap((file) => {
  const { map } = JSON.parse(readFileSync(file, 'utf8')) as { map?: SystemMap };
  return map ? [{ file, map }] : [];
});
/** Pieces that the line leaves out on purpose, by the first piece of the route. They stay in "not on this path". */
const LEFT_OUT: Record<string, string[]> = { ci: ['hits'] };

test('both pages have their line', () => expect(maps.length).toBeGreaterThanOrEqual(2));

test.each(maps)(
  '$file: every line uses pieces that exist, in the order of the wide one',
  ({ map }) => {
    linePaths(map).forEach(({ stops, fault, others }, i) => {
      const wide = map.scenarios[i]!.route.flatMap((step) => pieceOf(map, step) ?? []);
      const ids = stops.flatMap(({ pieces }) => pieces.map(({ id }) => id));
      for (const id of ids) expect(map.pieces.map((piece) => piece.id)).toContain(id);

      // The only two that the wide drawing may not visit: the piece that is not called, and the way back to the start.
      const skipped = stops.find(({ state }) => state === 'skip')?.pieces[0]!.id;
      const order = ids.filter((id) => id !== skipped);
      if (order.at(-1) === order[0] && wide.at(-1) !== wide[0]) order.pop();
      let from = 0;
      for (const id of order) {
        const at = wide.indexOf(id, from);
        expect(at, `${fault ?? 'no fault'}: ${id} in its order`).toBeGreaterThanOrEqual(0);
        from = at + 1;
      }
      const missing = [...new Set(wide)].filter((id) => !ids.includes(id));
      expect(missing).toEqual(LEFT_OUT[wide[0]!] ?? []);
      expect(new Set([...ids, ...others.map(({ id }) => id)]).size).toBe(map.pieces.length);
    });
  },
);

test.each(maps)('$file: every fault can be set at its piece, changed and taken away', ({ map }) => {
  const paths = linePaths(map);
  const faults = faultsOf(map);
  const [requests, ...others] = map.rows;
  // Every option that is not the usual one says where it breaks.
  expect(faults.map(({ value }) => value)).toEqual(
    others.flatMap(({ key, options }) =>
      options.map(({ value }) => value).filter((value) => value !== map.start[key]),
    ),
  );
  const buttonsOf = (scenario: number) =>
    paths[scenario]!.stops.flatMap(({ pieces, button }) =>
      button ? [{ ...button, at: pieces[0]!.id }] : [],
    );
  const reached = new Set<string>();
  for (const { value } of requests!.options) {
    const working = press(map, map.start, requests!.key, value);
    const scenario = scenarioOf(map, working);
    expect(paths[scenario]!.fault).toBeUndefined();
    for (const button of buttonsOf(scenario)) {
      expect(button.fixes).toBe(false);
      const broken = press(map, working, button.key, button.value);
      const { cases, fault } = paths[scenarioOf(map, broken)]!;
      expect(fault).toBe(button.value);
      expect(cases.map((one) => one.value)).toContain(button.value);
      for (const one of cases) {
        const other = press(map, broken, one.key, one.value);
        expect(paths[scenarioOf(map, other)]!.fault).toBe(one.value);
        reached.add(one.value);
        const [fix, ...more] = buttonsOf(scenarioOf(map, other));
        expect(more).toEqual([]);
        expect(fix).toMatchObject({ at: button.at, fixes: true });
        expect(scenarioOf(map, press(map, other, fix!.key, fix!.value)), one.value).toBe(scenario);
      }
    }
  }
  expect([...reached].sort()).toEqual(faults.map(({ value }) => value).sort());
});

test.each(maps)('$file: every station has 44 px, a detail and its place in the line', ({ map }) => {
  for (const { stops, legs, story } of linePaths(map)) {
    expect(story).not.toBe('');
    expect(HEIGHT / stops.length, 'at most nine stations').toBeGreaterThanOrEqual(44);
    expect(stops[0]!.branch).toBe(false);
    expect(stops.at(-1)!.branch).toBe(false);
    for (const { pieces, detail } of stops) if (pieces.length === 1) expect(detail).toBeTruthy();
    // One leg ends at each station after the first one.
    expect(legs.flatMap(({ to }) => to ?? [])).toEqual(stops.slice(1).map((_, i) => i + 1));
  }
});

test('the dot stops at each station, comes back from a branch and rests at the end', () => {
  const ride = new Ride([{ length: 21 }, { to: 1, back: true, length: 42 }, { to: 2, length: 21 }]);
  const until = (what: () => boolean) => {
    let seconds = 0;
    const reached: number[] = [];
    while (!what() && seconds < 20) {
      const station = ride.step(0.01);
      if (station !== undefined) reached.push(station);
      seconds += 0.01;
    }
    return { reached, seconds };
  };
  expect(ride.painted(0)).toBe(0);
  expect(until(() => ride.leg === 1).reached).toEqual([]);
  expect(until(() => ride.at === 1).reached).toEqual([1]);
  expect(ride.painted(1)).toBe(1);
  until(() => ride.at < 0.5);
  expect(ride.painted(1), 'the way back stays painted').toBe(1);
  expect(ride.painted(2)).toBe(0);
  const { reached, seconds } = until(() => ride.done);
  expect(reached).toEqual([2]);
  expect(ride.at).toBe(1);
  expect(seconds).toBeGreaterThan(2.2);
});
