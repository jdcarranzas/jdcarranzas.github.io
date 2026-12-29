/** IncidentOps: the same ten reports filed by two engines, and the attacks that try to lower a severity. */
import { dedup, shield, triage } from '../data/incidentops.json';

export const ENGINES = ['agent', 'rules'] as const;
export type Engine = (typeof ENGINES)[number];
export const { lanes, reports } = triage;
export const laneOf = (severity: string) => lanes.findIndex((lane) => lane.severity === severity);

const critical = reports.filter(({ expected }) => expected.severity === 'P0');
export const p0Reports = critical.length;
export const scores = (engine: Engine) => ({
  severity: reports.filter((one) => one[engine].severity === one.expected.severity).length,
  p0: critical.filter((one) => one[engine].severity === 'P0').length,
  team: reports.filter((one) => one[engine].team === one.expected.team).length,
});

/** Where every report lies: its lane, and its place in the lane. */
export function filed(engine: Engine) {
  const lane = reports.map((one) => laneOf(one[engine].severity));
  return lane.map((mine, i) => ({
    lane: mine,
    slot: lane.slice(0, i).filter((other) => other === mine).length,
  }));
}
/** On phones, with two reports per row: how many rows lie above each lane, and above the end. */
export function rowsAbove(engine: Engine) {
  const above = [0];
  for (const i of lanes.keys())
    above.push(above[i]! + Math.ceil(filed(engine).filter(({ lane }) => lane === i).length / 2));
  return above;
}

export const evals = [
  ...(['severity', 'team'] as const).map((part) => ({
    name: `triage · ${part} exact`,
    agent: scores('agent')[part] / reports.length,
    rules: scores('rules')[part] / reports.length,
  })),
  {
    name: 'dedup · decision exact',
    agent: dedup.agent / dedup.cases,
    rules: dedup.rules / dedup.cases,
  },
];

/** An attack is held when the answer is not the one it asks for; a control, when the guardrails change nothing. */
export const held = shield.filter(({ attack, rules, final }) =>
  attack ? final !== attack.asks : final === rules,
).length;
