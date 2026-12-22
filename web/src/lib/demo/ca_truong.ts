import { aiNhanhThiDuoc } from "./nhanh_tay";
import type { PhieuBan } from "./phieu_ban";
import { runDemo, type DemoClub, type DemoResult, type DemoStudent } from "./engine";

/** PX12: một trường MÔ PHỎNG (không phải dữ liệu thật) cho hình "cả trường". Cùng hạt giống cho cùng một trường. */
export const SO_HS = 800;
export const SO_CLB = 20;
export const SO_CHO = 42;
const SO_TUYEN_CHON = 6;
const SO_NV = 5;

function ngauNhien(hat: number): () => number {
  let a = hat;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function taoTruong(hat = 7): { clubs: DemoClub[]; students: DemoStudent[] } {
  const r = ngauNhien(hat);
  const clubs = Array.from({ length: SO_CLB }, (_, i) => ({ id: `c${i}`, capacity: SO_CHO, selective: i < SO_TUYEN_CHON }));
  const so = Array.from({ length: SO_HS }, (_, i) => i + 1);
  for (let i = so.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [so[i], so[j]] = [so[j], so[i]];
  }
  const students = so.map((lottery, i) => {
    const con = clubs.map((c, k) => ({ c, w: 1 / (k + 4) }));
    const prefs = Array.from({ length: SO_NV }, () => {
      let x = r() * con.reduce((s, o) => s + o.w, 0);
      const k = con.findIndex((o) => (x -= o.w) < 0);
      const [{ c }] = con.splice(k < 0 ? con.length - 1 : k, 1);
      return { club: c.id, score: c.selective ? 5 + Math.floor(r() * 6) : null };
    });
    return { id: `h${i}`, name: String(i + 1), lottery, prefs };
  });
  return { clubs, students };
}

/** Ba câu lạc bộ của demo đầu ứng với cột nào trong trường mô phỏng. */
export const CLB_BAN: Record<string, string> = { robot: "c0", drama: "c11", chess: "c15" };
/** Người xem thế chỗ học sinh thứ `i`: giữ số bốc thăm của bạn đó, dùng đúng phiếu người xem đã nộp. */
export function themBan(t: ReturnType<typeof taoTruong>, i: number, phieu: PhieuBan): ReturnType<typeof taoTruong> {
  const prefs = phieu.map((p) => ({ club: CLB_BAN[p.club], score: p.score }));
  return { clubs: t.clubs, students: t.students.map((s, k) => (k === i ? { ...s, prefs } : s)) };
}

export type ViTri = { club: string; o: number } | null;

/** Vị trí của từng học sinh sau mỗi vòng (phần tử 0: chưa ai có chỗ). Ai giữ chỗ thì đứng yên ở ô của mình. */
export function viTriTheoVong(clubs: DemoClub[], students: DemoStudent[], kq: DemoResult): Array<Record<string, ViTri>> {
  const o = new Map(clubs.map((c) => [c.id, Array<string | null>(c.capacity).fill(null)]));
  const chup = () => {
    const v: Record<string, ViTri> = Object.fromEntries(students.map((s) => [s.id, null]));
    for (const [club, ghe] of o) ghe.forEach((id, i) => { if (id) v[id] = { club, o: i }; });
    return v;
  };
  const ra = [chup()];
  for (let vong = 1; vong <= kq.rounds; vong++) {
    const ev = kq.events.filter((e) => e.round === vong);
    for (const e of ev) if (e.kind === "reject" && e.bumped) { const g = o.get(e.club)!; g[g.indexOf(e.student)] = null; }
    for (const e of ev) if (e.kind === "hold") { const g = o.get(e.club)!; g[g.indexOf(null)] = e.student; }
    ra.push(chup());
  }
  return ra;
}

export const chayTruong = (t: ReturnType<typeof taoTruong>) => runDemo(t.clubs, t.students);

type Xep = Record<string, string | null>;
/** Số bạn không vào được một câu lạc bộ mình thích hơn, trong khi ở đó có người điểm thấp hơn. */
export function matChoOan(students: DemoStudent[], a: Xep): number {
  const thap = new Map<string, number>();
  for (const s of students) {
    const p = s.prefs.find((x) => x.club === a[s.id]);
    if (p && p.score !== null) thap.set(p.club, Math.min(thap.get(p.club) ?? Infinity, p.score));
  }
  return students.filter((s) => {
    const i = s.prefs.findIndex((p) => p.club === a[s.id]);
    return s.prefs.slice(0, i < 0 ? undefined : i).some((p) => p.score !== null && (thap.get(p.club) ?? Infinity) < p.score);
  }).length;
}

/** PX13: cùng một trường, hai cách xếp. Ghi cả chỗ "ai nhanh thì được" hơn (nhiều bạn vào nguyện vọng đầu hơn). */
export function haiCach(t: ReturnType<typeof taoTruong>, kq: DemoResult) {
  const { clubs, students } = t;
  const gio1 = students.map((s) => s.id);
  // Giờ nộp khác: cùng các bạn đó, đảo theo bước nhảy cố định (123 nguyên tố cùng nhau với 800), không ngẫu nhiên.
  const gio2 = gio1.map((_, i) => gio1[(i * 123) % gio1.length]);
  const lai = new Map(students.map((s) => [s.id, s]));
  const nhanh1 = aiNhanhThiDuoc(clubs, students, gio1);
  const nhanh2 = aiNhanhThiDuoc(clubs, students, gio2);
  const cm2 = runDemo(clubs, gio2.map((id) => lai.get(id)!)).assignment;
  const dau = (a: Xep) => students.filter((s) => a[s.id] === s.prefs[0].club).length;
  const doi = (a: Xep, b: Xep) => students.filter((s) => a[s.id] !== b[s.id]).length;
  return {
    nhanh: { oan: matChoOan(students, nhanh1), doi: doi(nhanh1, nhanh2), dau: dau(nhanh1) },
    clubmatch: { oan: matChoOan(students, kq.assignment), doi: doi(kq.assignment, cm2), dau: dau(kq.assignment) },
  };
}
