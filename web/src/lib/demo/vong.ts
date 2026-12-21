import type { DemoEvent } from "./engine";

export interface RoundGroup {
  round: number;
  events: DemoEvent[];
}

/** Engine events grouped by round, order kept. Used by the static (reduced-motion) step list. Pure. */
export function groupByRound(events: DemoEvent[]): RoundGroup[] {
  const out: RoundGroup[] = [];
  for (const e of events) {
    const last = out[out.length - 1];
    if (last && last.round === e.round) last.events.push(e);
    else out.push({ round: e.round, events: [e] });
  }
  return out;
}
