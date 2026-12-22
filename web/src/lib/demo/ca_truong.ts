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
