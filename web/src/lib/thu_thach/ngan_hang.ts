/**
 * Ngân hàng câu hỏi của thử thách (W4-L2). Thuần: không đụng cơ sở dữ liệu, không đọc môi trường.
 * Một nguồn sự thật cho: kiểm tra từng câu, kiểm tra ngân hàng so với cơ cấu độ khó, rút bộ xem thử,
 * và nhập/xuất JSON. Mã lỗi `{code, params}` (bất biến 6); câu chữ ở messages `hocKy.loi.*`.
 * Mọi giới hạn ở đây KHỚP với `soan_cau_hoi` và các ràng buộc trong migration W4 (SQL vẫn là hàng rào thật).
 */
import type { Loi } from "../supabase/rest";

export const DO_KHO = ["easy", "medium", "hard"] as const;
export type DoKho = (typeof DO_KHO)[number];
export type LoaiCau = "mcq" | "numeric" | "upload";
export type LoaiThuThach = "QUIZ" | "MEDIA";
export type CoCau = Record<DoKho, number>;

export const CO_CAU_MAC_DINH: CoCau = { easy: 4, medium: 4, hard: 2 };
export const TOI_DA_CAU = 300;
export const TOI_DA_DAP_AN = 6;
export const TOI_DA_CHU_DE = 1000;
export const TOI_DA_CHU_DAP_AN = 200;
export const TOI_DA_JSON = 400_000;

export type DapAn = { choice: number } | { value: number; tolerance: number } | null;

export interface CauHoi {
  id?: string;
  kind: LoaiCau;
  stem: string;
  /** Chỉ cho `mcq`: 2 đến 6 lựa chọn. */
  options?: string[];
  difficulty: DoKho;
  /** Các câu cùng nhóm là biến thể của một ý; mỗi bộ đề chỉ rút tối đa một câu mỗi nhóm. */
  bankGroup: string | null;
  points: number;
  sort: number;
  key: DapAn;
}

const loi = (code: string, params: Loi["params"] = {}): Loi => ({ code, params });
const nguyen = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x);
const huuHan = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
export const NHOM = /^[A-Za-z0-9_.-]{1,64}$/;

/** Cơ cấu độ khó hợp lệ: ba khoá easy/medium/hard, số nguyên không âm, tổng ít nhất 1. */
export function kiemTraCoCau(m: unknown): Loi[] {
  if (typeof m !== "object" || m === null || Array.isArray(m)) return [loi("co_cau_sai")];
  const o = m as Record<string, unknown>;
  if (Object.keys(o).some((k) => !(DO_KHO as readonly string[]).includes(k))) return [loi("co_cau_sai")];
  let tong = 0;
  for (const k of DO_KHO) {
    const v = o[k] ?? 0;
    if (!nguyen(v) || v < 0 || v > 100) return [loi("co_cau_sai")];
    tong += v;
  }
  return tong >= 1 ? [] : [loi("co_cau_sai")];
}

/** Một câu hợp lệ trước khi gửi `soan_cau_hoi`. Mỗi câu trắc nghiệm có đúng MỘT đáp án đúng (chỉ số trong phạm vi). */
export function kiemTraCau(c: CauHoi): Loi[] {
  const e: Loi[] = [];
  const stem = (c.stem ?? "").trim();
  if (stem.length < 1 || stem.length > TOI_DA_CHU_DE) e.push(loi("cau_thieu_noi_dung"));
  if (!(DO_KHO as readonly string[]).includes(c.difficulty)) e.push(loi("cau_do_kho_sai"));
  if (c.bankGroup !== null && !NHOM.test(c.bankGroup)) e.push(loi("cau_nhom_sai"));
  if (!nguyen(c.points) || c.points < 1 || c.points > 10) e.push(loi("cau_diem_sai"));
  if (c.kind === "mcq") {
    const o = c.options ?? [];
    if (o.length < 2 || o.length > TOI_DA_DAP_AN || o.some((x) => typeof x !== "string" || x.trim() === "" || x.length > TOI_DA_CHU_DAP_AN)) {
      e.push(loi("cau_so_dap_an_sai"));
    } else if (new Set(o.map((x) => x.trim().toLowerCase())).size !== o.length) {
      e.push(loi("cau_dap_an_trung"));
    }
    const k = c.key as { choice?: unknown } | null;
    if (!k || !nguyen(k.choice) || k.choice < 0 || k.choice >= o.length) e.push(loi("cau_thieu_dap_an_dung"));
  } else if (c.kind === "numeric") {
    const k = c.key as { value?: unknown; tolerance?: unknown } | null;
    if (!k || !huuHan(k.value)) e.push(loi("cau_dap_an_so_sai"));
    else if (!huuHan(k.tolerance) || k.tolerance < 0) e.push(loi("cau_sai_so_sai"));
  } else if (c.kind !== "upload") {
    e.push(loi("cau_loai_sai"));
  }
  return e;
}

/** Số nhóm ý khác nhau (đúng như phép rút của SQL: mỗi `bank_group` chỉ được một câu, câu không nhóm tính riêng). */
export function demNhom(cau: CauHoi[], dk: DoKho): number {
  const g = new Set<string>();
  cau.forEach((c, i) => {
    if (c.difficulty === dk && c.kind !== "upload") g.add(c.bankGroup ?? `#${c.id ?? i}`);
  });
  return g.size;
}

export interface TinhTrang {
  /** Mỗi độ khó: cần bao nhiêu (theo cơ cấu), đang có bao nhiêu nhóm ý khác nhau. */
  moiDoKho: Record<DoKho, { can: number; co: number }>;
  loi: Loi[];
}

/**
 * Ngân hàng đủ lớn cho cơ cấu? Trả số liệu từng độ khó cho màn hình và các lỗi chặn mở thử thách.
 * MEDIA: cần ít nhất một câu `upload`. QUIZ: không có câu `upload`.
 */
export function kiemTraNganHang(loai: LoaiThuThach, cau: CauHoi[], coCau: CoCau): TinhTrang {
  const e: Loi[] = [...kiemTraCoCau(coCau)];
  const moi = {} as TinhTrang["moiDoKho"];
  for (const d of DO_KHO) moi[d] = { can: loai === "QUIZ" ? coCau[d] ?? 0 : 0, co: demNhom(cau, d) };
  if (cau.length > TOI_DA_CAU) e.push(loi("ngan_hang_qua_lon", { toi_da: TOI_DA_CAU }));
  cau.forEach((c, i) => {
    const sai = kiemTraCau(c);
    if (sai.length) e.push({ code: sai[0].code, params: { ...sai[0].params, vi_tri: i + 1 } });
    if (loai === "QUIZ" && c.kind === "upload") e.push(loi("cau_khong_hop_loai", { vi_tri: i + 1 }));
    if (loai === "MEDIA" && c.kind !== "upload") e.push(loi("cau_khong_hop_loai", { vi_tri: i + 1 }));
  });
  if (loai === "QUIZ") {
    for (const d of DO_KHO) if (moi[d].co < moi[d].can) e.push(loi("ngan_hang_thieu", { do_kho: d, can: moi[d].can, co: moi[d].co }));
  } else if (!cau.some((c) => c.kind === "upload")) {
    e.push(loi("ngan_hang_thieu", { do_kho: "upload", can: 1, co: 0 }));
  }
  return { moiDoKho: moi, loi: e };
}

// ------------------------------------------------------------------ bộ đề xem thử (cùng cách rút với SQL)
/** Bộ sinh số giả ngẫu nhiên có hạt giống: xem thử lặp lại được và test kiểm được. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function xao<T>(a: readonly T[], rnd: () => number): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export interface CauXemThu {
  index: number;
  kind: LoaiCau;
  stem: string;
  /** Đáp án đã xáo; `id` là chỉ số gốc (bộ đề thật gửi đúng dạng này, KHÔNG kèm đáp án đúng). */
  options: { id: number; text: string }[];
  points: number;
}

/**
 * Bộ câu một học sinh sẽ nhận: đúng cơ cấu độ khó, mỗi nhóm một câu, xáo thứ tự câu và đáp án.
 * Hàm này không nhận và không trả đáp án đúng.
 * @throws không bao giờ; ngân hàng thiếu thì trả `{ loi }`.
 */
export function rutBoXemThu(loai: LoaiThuThach, cau: CauHoi[], coCau: CoCau, rnd: () => number): { bo: CauXemThu[]; loi: Loi[] } {
  const tt = kiemTraNganHang(loai, cau, coCau);
  if (tt.loi.length) return { bo: [], loi: tt.loi };
  const chon: CauHoi[] = [];
  if (loai === "QUIZ") {
    for (const d of DO_KHO) {
      const theoNhom = new Map<string, CauHoi[]>();
      cau.forEach((c, i) => {
        if (c.difficulty !== d) return;
        const k = c.bankGroup ?? `#${c.id ?? i}`;
        theoNhom.set(k, [...(theoNhom.get(k) ?? []), c]);
      });
      const moiNhomMotCau = [...theoNhom.values()].map((g) => g[Math.floor(rnd() * g.length)]);
      chon.push(...xao(moiNhomMotCau, rnd).slice(0, coCau[d]));
    }
  } else {
    chon.push(...cau.filter((c) => c.kind === "upload").sort((a, b) => a.sort - b.sort));
  }
  const bo = (loai === "QUIZ" ? xao(chon, rnd) : chon).map((c, index): CauXemThu => ({
    index, kind: c.kind, stem: c.stem.trim(), points: c.points,
    options: c.kind === "mcq" ? xao((c.options ?? []).map((text, id) => ({ id, text })), rnd) : [],
  }));
  return { bo, loi: [] };
}

// ------------------------------------------------------------------ nhập / xuất JSON
export const DINH_DANG = "clubmatch-ngan-hang-cau-hoi";
export const PHIEN_BAN = 1;

export interface TepNganHang { dinhDang: string; phienBan: number; loai: LoaiThuThach; cauHoi: CauHoi[] }

/** Xuất toàn bộ ngân hàng (kèm đáp án: chỉ gọi cho người quản lý thử thách). Không kèm id: nhập lại sẽ tạo câu mới. */
export function xuatJson(loai: LoaiThuThach, cau: CauHoi[]): string {
  const tep: TepNganHang = {
    dinhDang: DINH_DANG, phienBan: PHIEN_BAN, loai,
    cauHoi: cau.map((c, i) => {
      const ra: CauHoi = { ...c, sort: nguyen(c.sort) ? c.sort : i };
      delete ra.id;
      return ra;
    }),
  };
  return JSON.stringify(tep, null, 2);
}

function docCau(x: unknown): CauHoi | null {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const kind = o.kind;
  if (kind !== "mcq" && kind !== "numeric" && kind !== "upload") return null;
  if (typeof o.stem !== "string") return null;
  const options = Array.isArray(o.options) ? o.options : undefined;
  if (options !== undefined && options.some((s) => typeof s !== "string")) return null;
  const k = o.key;
  let key: DapAn = null;
  if (typeof k === "object" && k !== null && !Array.isArray(k)) {
    const kk = k as Record<string, unknown>;
    if ("choice" in kk) key = { choice: kk.choice as number };
    else if ("value" in kk) key = { value: kk.value as number, tolerance: (kk.tolerance ?? 0) as number };
  }
  return {
    kind, stem: o.stem, options: options as string[] | undefined,
    difficulty: (o.difficulty ?? "medium") as DoKho,
    bankGroup: o.bankGroup === undefined || o.bankGroup === null ? null : (typeof o.bankGroup === "string" ? o.bankGroup : "\u0000"),
    points: (o.points ?? 1) as number, sort: nguyen(o.sort) ? o.sort : 0, key,
  };
}

/**
 * Đọc tệp JSON nhập. Nghiêm ngặt: sai định dạng, quá lớn, quá nhiều câu, hay bất kỳ câu nào sai thì KHÔNG nhập câu nào
 * (lỗi kèm `vi_tri`). Loại câu phải hợp với loại thử thách (`loaiThuThach`).
 */
export function docJson(vanBan: string, loaiThuThach: LoaiThuThach): { ok: boolean; cau: CauHoi[]; loi: Loi[] } {
  const that = (...e: Loi[]) => ({ ok: false, cau: [] as CauHoi[], loi: e });
  if (vanBan.length > TOI_DA_JSON) return that(loi("tep_qua_lon"));
  let g: unknown;
  try {
    g = JSON.parse(vanBan);
  } catch {
    return that(loi("tep_khong_hop_le"));
  }
  const t = g as Partial<TepNganHang> | null;
  if (!t || typeof t !== "object" || t.dinhDang !== DINH_DANG || t.phienBan !== PHIEN_BAN || !Array.isArray(t.cauHoi)) return that(loi("tep_khong_hop_le"));
  if (t.loai !== loaiThuThach) return that(loi("tep_sai_loai", { loai: String(t.loai) }));
  if (t.cauHoi.length === 0) return that(loi("tep_khong_hop_le"));
  if (t.cauHoi.length > TOI_DA_CAU) return that(loi("ngan_hang_qua_lon", { toi_da: TOI_DA_CAU }));
  const cau: CauHoi[] = [];
  const e: Loi[] = [];
  t.cauHoi.forEach((x, i) => {
    const c = docCau(x);
    if (!c) { e.push(loi("tep_khong_hop_le", { vi_tri: i + 1 })); return; }
    const sai = kiemTraCau(c);
    if (sai.length) e.push({ code: sai[0].code, params: { vi_tri: i + 1 } });
    else if ((loaiThuThach === "QUIZ") === (c.kind === "upload")) e.push(loi("cau_khong_hop_loai", { vi_tri: i + 1 }));
    else cau.push(c);
  });
  return e.length ? that(...e) : { ok: true, cau, loi: [] };
}

/** Câu → thân `soan_cau_hoi`: `{question, key}`. Nội dung thô, chưa gồm id (câu mới) trừ khi `c.id` có. */
export function thanSoanCau(c: CauHoi): { question: Record<string, unknown>; key: Record<string, unknown> } {
  const body: Record<string, unknown> = { stem: c.stem.trim() };
  if (c.kind === "mcq") body.options = (c.options ?? []).map((s) => s.trim());
  const key: Record<string, unknown> = c.kind === "mcq" ? { choice: (c.key as { choice: number }).choice }
    : c.kind === "numeric" ? { value: (c.key as { value: number }).value, tolerance: (c.key as { tolerance: number }).tolerance } : {};
  return {
    question: {
      ...(c.id ? { id: c.id } : {}), kind: c.kind, body, difficulty: c.difficulty, bank_group: c.bankGroup, points: c.points, sort: c.sort,
    },
    key,
  };
}
