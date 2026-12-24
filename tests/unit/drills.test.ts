import { expect, test } from 'vitest';
import data from '../../src/data/keycloak-e2e.json';
import {
  DRILLS,
  Requests,
  SAMPLE,
  START,
  at,
  fault,
  readings,
  slowLogins,
  speed,
  type Drill,
} from '../../src/lib/drills';
import { timeline } from '../../src/lib/pipeline';

const drills = Object.keys(DRILLS) as Drill[];

test.each([
  ['replica', 94, 180, 187],
  ['database', 92, 300, 307],
  ['saturation', 190, 360, 362],
] as const)('%s: alert at %i s, fault removed at %i s, recovered at %i s', (drill, ...times) => {
  const { alert, heal, recovered } = data.drills[drill];
  expect([alert, heal, recovered]).toEqual(times);
});

test.each(drills)('%s has a sample every 15 s, from the start to the end or later', (drill) => {
  const { end, heal, rps, err, p95, up, kc, lb } = data.drills[drill];
  const samples = (end - START) / SAMPLE + 1;
  for (const series of [err, p95, up, kc, lb]) expect(series).toHaveLength(rps.length);
  expect(Math.abs(rps.length - samples)).toBeLessThanOrEqual(4);
  // The slider can stop where the fault is removed.
  expect((heal - START) % SAMPLE).toBe(0);
});

test('without a replica 6 logins pass 250 ms, all right after the kill, and none fails', () => {
  expect(slowLogins).toBe(6);
  const slow = data.loginTimes.flatMap((ms, i) => (ms > data.objective ? [i + START] : []));
  expect([Math.min(...slow), Math.max(...slow)]).toEqual([1, 6]);
  expect(data.loginTimes).toHaveLength(data.drills.replica.end - START + 1);
  expect(data.drills.replica.failed).toBe(0);
  expect(Math.max(...data.drills.replica.err)).toBe(0);
});

test('saturated, Keycloak sees nothing while the balancer does', () => {
  const { kc, lb, err } = data.drills.saturation;
  expect(new Set(kc)).toEqual(new Set([0]));
  expect(Math.max(...lb)).toBeGreaterThan(100);
  expect(Math.max(...err)).toBeGreaterThan(0.5);
});

test('reads between samples, and the alert shows once it fired', () => {
  expect(at('database', 'err', 22.5)).toBeCloseTo((0.093 + 0.364) / 2);
  expect(readings('database', 90).alert).toBe('none yet');
  expect(readings('database', 105)).toEqual({
    clock: 'T+105 s',
    failed: '75%',
    p95: '15.4 s',
    up: '2 / 2',
    alert: 'PostgreSQL down',
  });
  expect(readings('replica', START).clock).toBe('T−60 s');
});

test('the first 8 seconds without a replica go at 4×, and the rest at 30×', () => {
  expect([-1, 0, 7.9, 8].map((t) => speed('replica', t))).toEqual([30, 4, 4, 30]);
  expect(speed('database', 3)).toBe(30);
});

test('no request goes to a dead replica, and none fails in that drill', () => {
  expect(fault('replica', 3)).toBe('waiting');
  expect(fault('replica', 180)).toBe('none');
  const requests = new Requests(() => 0);
  for (let i = 0; i < 300; i++) requests.step('replica', 60, 1 / 60);
  expect(requests.draw()).toContain('<i');
  expect(requests.draw()).not.toContain('✕');
  // To the right of the middle there is only the second replica.
  const across = [...requests.draw().matchAll(/left:([\d.]+)%/g)].map(([, x]) => Number(x));
  expect(Math.max(...across)).toBeLessThanOrEqual(50);
});

test('the pipeline bars include the wait, and the longest one is told', () => {
  const { total, longest, bars } = timeline(data.pipeline.jobs);
  expect(total).toBe(14 * 60 + 20);
  expect([longest!.name, longest!.wait]).toEqual(['types', 3 * 60 + 36]);
  expect(bars.every(({ from }, i) => from === (bars[i - 1]?.to ?? 0))).toBe(true);
  expect(timeline([{ name: 'a', start: 5, seconds: 9 }]).longest).toBeNull();
});
