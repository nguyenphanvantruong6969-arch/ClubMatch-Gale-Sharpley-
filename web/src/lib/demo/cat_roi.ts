import type { ViTri } from "./ca_truong";
import type { DemoEvent, DemoStudent } from "./engine";

/**
 * PX16: chấm rơi như cát trong hình "cả trường". Chỉ tính ĐƯỜNG ĐI và THỜI ĐIỂM của từng hạt giữa hai khung;
 * ai vào đâu vẫn do `runDemo` quyết định. Hàm thuần: không DOM, không ngẫu nhiên.
 */
export type Diem = { t: number; x: number; y: number };
/** `vao`: hạt có chỗ (đổi màu khi chạm đáy). `tre` và `t` tính bằng mili giây, `x` và `y` theo hệ toạ độ của hình. */
export type Hat = { tre: number; keo: number; diem: Diem[]; vao: boolean };
export type KeHoach = { hat: Map<string, Hat>; tong: number; tocDo: number };
type XY = readonly [number, number];
export type Hinh = {
  /** Chỗ đợi phía trên của học sinh thứ i. */
  nha: (i: number) => XY;
  /** Ô thứ o của một câu lạc bộ. */
  cho: (club: string, o: number) => XY;
  /** Độ cao của miệng cột. */
  mieng: number;
};

const G = 0.0011; // đơn vị hình / ms²: rơi hết hình (khoảng 230 đơn vị) mất chừng 0,65 giây
const NGANG = 0.6; // ms cho mỗi đơn vị phải đi ngang, để hạt đi xa không vụt qua
const NAY = 2.5; // độ cao cú nảy khi chạm đáy
/** Số đoạn của một cú rơi; điểm thứ BUOC là lúc chạm. */
export const BUOC = 9;
const RAI = 28; // hai hạt liền nhau của một cột cách nhau
const LECH = 50; // lệch thêm của từng hạt; nhỏ hơn một hàng nên hàng dưới vẫn xong trước
const TRAN = 60; // đầy cột bao lâu thì hạt đầu tiên tràn ra
const SAU_CUNG = 260;

const thoiGian = (a: XY, b: XY) => Math.max(180, Math.sqrt((2 * Math.abs(b[1] - a[1])) / G), Math.abs(b[0] - a[0]) * NGANG);

/** Rơi nhanh dần; lệch sang ngang xong trước khi tới miệng cột, rồi rơi thẳng để không cắt qua cột bên cạnh. */
export function roi(a: XY, b: XY, mieng: number, buoc = BUOC): Diem[] {
  const T = thoiGian(a, b);
  const sMieng = b[1] > a[1] ? Math.min(1, Math.sqrt(Math.max(0, mieng - a[1]) / (b[1] - a[1]))) : 1;
  return Array.from({ length: buoc + 1 }, (_, k) => {
    const s = k / buoc;
    const p = sMieng > 0 ? Math.min(1, s / sMieng) : 1;
    return { t: s * T, x: a[0] + (b[0] - a[0]) * (1 - (1 - p) ** 2), y: a[1] + (b[1] - a[1]) * s * s };
  });
}

/** Bật lên chậm dần; còn ở trong cột thì đi thẳng, ra khỏi miệng mới lệch ngang. */
export function bat(a: XY, b: XY, mieng: number, buoc = BUOC): Diem[] {
  const T = thoiGian(a, b);
  const cao = a[1] - b[1];
  const sMieng = cao > 0 && a[1] > mieng ? 1 - Math.sqrt(Math.max(0, 1 - (a[1] - mieng) / cao)) : 0;
  return Array.from({ length: buoc + 1 }, (_, k) => {
    const s = k / buoc;
    const p = s <= sMieng ? 0 : (s - sMieng) / (1 - sMieng);
    return { t: s * T, x: a[0] + (b[0] - a[0]) * p, y: a[1] - cao * (1 - (1 - s) ** 2) };
  });
}

function nay([x, y]: XY): Diem[] {
  const T = 2 * Math.sqrt((2 * NAY) / G);
  return [1, 2, 3, 4].map((k) => ({ t: (k / 4) * T, x, y: y - 4 * NAY * (k / 4) * (1 - k / 4) }));
}
const noi = (a: Diem[], b: Diem[]) => [...a, ...b.filter((d) => d.t > 0).map((d) => ({ ...d, t: d.t + a[a.length - 1].t }))];

/** `buoc` lớn hơn chỉ để vẽ vệt cho mịn. Đường đi của một hạt trong một vòng, chưa kể lúc bắt đầu; null: đứng yên. `cham` là lúc tới ô hoặc tới miệng cột. */
export function duongHat(i: number, id: string, truoc: ViTri, sau: ViTri, suKien: DemoEvent[], h: Hinh, buoc = BUOC): { diem: Diem[]; cham: number } | null {
  const nha = h.nha(i);
  if (sau && truoc?.club !== sau.club) {
    const den = h.cho(sau.club, sau.o);
    const d = roi(nha, den, h.mieng, buoc);
    return { diem: noi(d, nay(den)), cham: d[d.length - 1].t };
  }
  if (truoc && !sau) return { diem: bat(h.cho(truoc.club, truoc.o), nha, h.mieng, buoc), cham: 0 };
  const loai = suKien.find((e) => e.kind === "reject" && e.student === id && !e.bumped);
  if (loai?.kind !== "reject") return null;
  const m: XY = [h.cho(loai.club, 1)[0], h.mieng - 6];
  const d = roi(nha, m, h.mieng, buoc);
  return { diem: noi(d, bat(m, nha, h.mieng, buoc)), cham: d[d.length - 1].t };
}

/** Vòng đầu chảy đủ lâu để nhìn; các vòng sau ít hạt thì nhanh lên, trừ vòng có hạt đang theo dõi. */
const toiDa = (vong: number, coTheoDoi: boolean) => (vong === 1 ? Infinity : coTheoDoi ? 1300 : vong <= 4 ? 900 : 320);

export function keHoachVong(vong: number, students: DemoStudent[], khung: Array<Record<string, ViTri>>, events: DemoEvent[], h: Hinh, theoDoi: string): KeHoach {
  const truoc = khung[vong - 1];
  const sau = khung[vong];
  const ev = events.filter((e) => e.round === vong);
  const lech = (i: number) => ((i * 37) % 101) * (LECH / 101);
  const di = new Map<string, { i: number; diem: Diem[]; cham: number }>();
  students.forEach((s, i) => { const d = duongHat(i, s.id, truoc[s.id], sau[s.id], ev, h); if (d) di.set(s.id, { i, ...d }); });

  // Thời điểm chạm (tới ô, hoặc tới miệng cột). Hàng dưới trước, hàng trên sau.
  const cham = new Map<string, number>();
  const day = new Map<string, number>();
  const vao = [...di.keys()].filter((id) => sau[id]).sort((a, b) => sau[a]!.o - sau[b]!.o);
  const dem = new Map<string, number>();
  for (const id of vao) {
    const c = sau[id]!.club;
    const k = dem.get(c) ?? 0;
    dem.set(c, k + 1);
    cham.set(id, k * RAI + lech(di.get(id)!.i));
  }
  if (vao.includes(theoDoi)) cham.set(theoDoi, Math.max(...cham.values()) + SAU_CUNG);
  for (const id of vao) day.set(sau[id]!.club, Math.max(day.get(sau[id]!.club) ?? 0, cham.get(id)!));
  // Cột đầy rồi mới tràn.
  const tran = new Map<string, string[]>();
  for (const e of ev) if (e.kind === "reject" && !e.bumped) tran.set(e.club, [...(tran.get(e.club) ?? []), e.student]);
  for (const [c, ids] of tran) ids.forEach((id, k) => cham.set(id, (day.get(c) ?? 0) + TRAN + k * Math.min(20, 700 / ids.length) + lech(di.get(id)!.i)));
  if (di.has(theoDoi) && !sau[theoDoi] && !truoc[theoDoi]) cham.set(theoDoi, Math.max(...cham.values()) + SAU_CUNG);
  // Ai bị thế chỗ thì bật lên ngay khi bạn thế chỗ tới nơi.
  const thay = new Map(vao.map((id) => [`${sau[id]!.club}:${sau[id]!.o}`, id]));
  for (const id of di.keys()) if (truoc[id] && !sau[id]) cham.set(id, (cham.get(thay.get(`${truoc[id]!.club}:${truoc[id]!.o}`) ?? "") ?? 0) - 90);

  // Dời cả vòng để hạt sớm nhất bắt đầu ở 0.
  const dau = Math.min(...[...di].map(([id, d]) => cham.get(id)! - d.cham));
  const hat = new Map<string, Hat>();
  for (const [id, d] of di) hat.set(id, { tre: cham.get(id)! - d.cham - dau, keo: d.diem[d.diem.length - 1].t, diem: d.diem, vao: !!sau[id] });
  const tong = di.size ? Math.max(...[...hat.values()].map((x) => x.tre + x.keo)) : 0;
  return { hat, tong, tocDo: Math.max(1, tong / toiDa(vong, di.has(theoDoi))) };
}
