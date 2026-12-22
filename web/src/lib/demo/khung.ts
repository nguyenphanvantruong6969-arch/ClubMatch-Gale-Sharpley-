import { order, type DemoClub, type DemoStudent, type RejectReason } from "./engine";
import type { DemoEvent } from "./engine";
import { groupByRound } from "./vong";

export interface TuChoi {
  student: string;
  club: string;
  reason: RejectReason;
  bumped: boolean;
  /** Những bạn giữ hết chỗ của câu lạc bộ lúc đó, theo thứ tự xét. */
  giu: string[];
}
export interface Cot {
  /** Đang giữ chỗ, theo thứ tự xét của câu lạc bộ. */
  giu: string[];
  /** Vừa xin vào vòng này, chưa xét. */
  xin: string[];
  /** Vừa bị từ chối vòng này. */
  loai: string[];
}
export interface Khung {
  round: number;
  pha: "xin" | "xet";
  cot: Record<string, Cot>;
  tuChoi: TuChoi[];
}

/** PX11: gộp sự kiện của `runDemo` thành hai khung mỗi vòng (xin chỗ, rồi xét). Không tự ghép; thứ tự xét lấy từ engine. */
export function dungKhung(events: DemoEvent[], clubs: DemoClub[], students: DemoStudent[]): Khung[] {
  const hang = new Map(clubs.map((c) => [c.id, order(students, c.id)]));
  const xep = (club: string, ids: string[]) => [...ids].sort((a, b) => hang.get(club)!.indexOf(a) - hang.get(club)!.indexOf(b));
  let giu: Record<string, string[]> = Object.fromEntries(clubs.map((c) => [c.id, []]));
  const khung: Khung[] = [];
  for (const g of groupByRound(events)) {
    const cua = (kind: DemoEvent["kind"], club: string) =>
      g.events.flatMap((e) => (e.kind === kind && "club" in e && e.club === club ? [e.student] : []));
    const truoc = giu;
    khung.push({ round: g.round, pha: "xin", tuChoi: [], cot: Object.fromEntries(clubs.map((c) => [c.id, { giu: truoc[c.id], xin: cua("propose", c.id), loai: [] }])) });
    giu = Object.fromEntries(clubs.map((c) => {
      const loai = new Set(cua("reject", c.id));
      return [c.id, xep(c.id, [...truoc[c.id], ...cua("hold", c.id)].filter((id) => !loai.has(id)))];
    }));
    const sau = giu;
    khung.push({
      round: g.round,
      pha: "xet",
      cot: Object.fromEntries(clubs.map((c) => [c.id, { giu: sau[c.id], xin: [], loai: xep(c.id, cua("reject", c.id)) }])),
      tuChoi: g.events.flatMap((e) => (e.kind === "reject" ? [{ student: e.student, club: e.club, reason: e.reason, bumped: e.bumped, giu: sau[e.club] }] : [])),
    });
  }
  return khung;
}
