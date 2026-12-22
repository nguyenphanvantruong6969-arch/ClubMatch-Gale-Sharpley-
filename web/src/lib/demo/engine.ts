/**
 * Teaching-size student-proposing deferred acceptance (Gale and Shapley), the same rule the kiosk's `run_rbda`
 * applies in its default configuration: no reserved seats, no medals.
 *
 * Priority at a club (kiosk `compute_club_priority`): students WITH a score at that club come first, higher
 * score first; everyone else follows; inside each group the lottery number decides (lower = earlier), then the id.
 * Preference rank never enters the priority (anti-endogeneity, invariant 2).
 *
 * The lottery order is an INPUT. It comes from the kiosk (fixtures made by web/scripts/tao_mau_demo.py), so the demo
 * never reimplements the lottery. This module is pure: no DOM, no randomness, same input gives the same output.
 */

export interface DemoClub {
  id: string;
  capacity: number;
  /** Display only: a selective club is one whose applicants have scores. */
  selective: boolean;
}
export interface DemoPref {
  club: string;
  score: number | null;
}
export interface DemoStudent {
  id: string;
  name: string;
  lottery: number;
  prefs: DemoPref[];
}

export type RejectReason = "score" | "lottery";

export type DemoEvent =
  | { kind: "propose"; round: number; student: string; club: string }
  | { kind: "hold"; round: number; student: string; club: string }
  | { kind: "reject"; round: number; student: string; club: string; reason: RejectReason; bumped: boolean }
  | { kind: "out"; round: number; student: string };

export interface DemoResult {
  assignment: Record<string, string | null>;
  /** 1-based position of the club in the student's list, or null when unmatched. */
  choiceRank: Record<string, number | null>;
  rounds: number;
  events: DemoEvent[];
}

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Sort key at one club: [tier, -score, lottery, id] compared lexicographically. */
export function order(students: DemoStudent[], club: string): string[] {
  const scoreAt = (s: DemoStudent) => s.prefs.find((p) => p.club === club)?.score ?? null;
  return students
    .filter((s) => s.prefs.some((p) => p.club === club))
    .sort((a, b) => {
      const sa = scoreAt(a);
      const sb = scoreAt(b);
      if ((sa !== null) !== (sb !== null)) return sa !== null ? -1 : 1;
      if (sa !== null && sb !== null && sa !== sb) return sb - sa;
      return a.lottery - b.lottery || cmp(a.id, b.id);
    })
    .map((s) => s.id);
}

export function runDemo(clubs: DemoClub[], students: DemoStudent[]): DemoResult {
  const byId = new Map(students.map((s) => [s.id, s]));
  const rank = new Map<string, Map<string, number>>();
  for (const c of clubs) rank.set(c.id, new Map(order(students, c.id).map((id, i) => [id, i])));
  const scoreAt = (sid: string, club: string) => byId.get(sid)?.prefs.find((p) => p.club === club)?.score ?? null;

  const next = new Map(students.map((s) => [s.id, 0]));
  const held = new Map<string, string[]>(clubs.map((c) => [c.id, []]));
  const events: DemoEvent[] = [];
  let unassigned = students.filter((s) => s.prefs.length > 0).map((s) => s.id);
  let round = 0;

  while (unassigned.length > 0) {
    round += 1;
    const proposals = new Map<string, string[]>(clubs.map((c) => [c.id, []]));
    const still: string[] = [];
    for (const sid of unassigned) {
      const club = byId.get(sid)!.prefs[next.get(sid)!]?.club;
      if (club === undefined || !proposals.has(club)) {
        next.set(sid, next.get(sid)! + 1);
        if (next.get(sid)! < byId.get(sid)!.prefs.length) still.push(sid);
        else events.push({ kind: "out", round, student: sid });
        continue;
      }
      proposals.get(club)!.push(sid);
      events.push({ kind: "propose", round, student: sid, club });
    }
    for (const c of clubs) {
      const fresh = proposals.get(c.id)!;
      if (fresh.length === 0) continue;
      const pool = [...held.get(c.id)!, ...fresh];
      const r = rank.get(c.id)!;
      const sorted = [...pool].sort((a, b) => r.get(a)! - r.get(b)!);
      const accepted = sorted.slice(0, c.capacity);
      const keep = new Set(accepted);
      const worst = accepted[accepted.length - 1];
      for (const sid of pool) {
        const wasHeld = held.get(c.id)!.includes(sid);
        if (keep.has(sid)) {
          if (!wasHeld) events.push({ kind: "hold", round, student: sid, club: c.id });
          continue;
        }
        const sa = scoreAt(sid, c.id);
        const sw = worst === undefined ? null : scoreAt(worst, c.id);
        const reason: RejectReason = (sa !== null) !== (sw !== null) || (sa !== null && sw !== null && sa !== sw) ? "score" : "lottery";
        events.push({ kind: "reject", round, student: sid, club: c.id, reason, bumped: wasHeld });
        next.set(sid, next.get(sid)! + 1);
        if (next.get(sid)! < byId.get(sid)!.prefs.length) still.push(sid);
        else events.push({ kind: "out", round, student: sid });
      }
      held.set(c.id, accepted);
    }
    unassigned = still;
  }

  const assignment: Record<string, string | null> = {};
  const choiceRank: Record<string, number | null> = {};
  for (const s of students) {
    assignment[s.id] = null;
    choiceRank[s.id] = null;
  }
  for (const [club, list] of held) {
    for (const sid of list) {
      assignment[sid] = club;
      choiceRank[sid] = byId.get(sid)!.prefs.findIndex((p) => p.club === club) + 1;
    }
  }
  return { assignment, choiceRank, rounds: round, events };
}
