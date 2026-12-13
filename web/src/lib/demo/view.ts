import type { DemoClub, DemoEvent, DemoStudent } from "./engine";

export type StudentView =
  | { state: "idle" }
  | { state: "proposing"; club: string }
  | { state: "held"; club: string }
  | { state: "rejected"; club: string }
  | { state: "out" };

export interface StageView {
  students: Record<string, StudentView>;
  heldCount: Record<string, number>;
}

/** What the stage shows after the first `step` events: a pure reduction, so Back and Reset need no extra state. */
export function viewAt(events: DemoEvent[], step: number, clubs: DemoClub[], students: DemoStudent[]): StageView {
  const st: Record<string, StudentView> = Object.fromEntries(students.map((s) => [s.id, { state: "idle" } as StudentView]));
  const heldCount: Record<string, number> = Object.fromEntries(clubs.map((c) => [c.id, 0]));
  for (const e of events.slice(0, step)) {
    if (e.kind === "propose") st[e.student] = { state: "proposing", club: e.club };
    else if (e.kind === "hold") {
      st[e.student] = { state: "held", club: e.club };
      heldCount[e.club] += 1;
    } else if (e.kind === "reject") {
      st[e.student] = { state: "rejected", club: e.club };
      if (e.bumped) heldCount[e.club] -= 1;
    } else st[e.student] = { state: "out" };
  }
  return { students: st, heldCount };
}
