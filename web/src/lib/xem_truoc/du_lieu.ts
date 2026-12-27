/**
 * XT1: xem trước câu lạc bộ. Học sinh đọc qua hàm SQL hẹp `xem_truoc_clb`; dấu quan tâm chỉ của chính mình và không đi đâu khác.
 * Mọi lỗi (kể cả chưa chạy migration) trả null: các trang cũ chạy như trước.
 */
import type { Kq, Rest } from "../db/rest";
import type { ClbDangKy } from "../hoc_ky/phieu_dang_ky";
import { laChuDe } from "./chu_de";

export interface GioiThieu { buoi_thuong_lam: string; can_chuan_bi: string; nguoi_phu_trach: string }
export interface ClbXemTruoc extends GioiThieu {
  id: string; day_id: string; name: string; type: ClbDangKy["type"]; description: string;
  capacity: number | null; room_capacity: number | null; quan_tam: boolean;
  /** BT1: thiếu khi chưa chạy migration. */
  chu_de?: string | null;
}
export interface XemTruoc {
  term: { id: string; name: string; phase: string };
  bat: boolean;
  buoi: { id: string; label: string; weekday: number | null }[];
  clb: ClbXemTruoc[];
}

export const O_GIOI_THIEU = ["buoi_thuong_lam", "can_chuan_bi", "nguoi_phu_trach"] as const;
export const DAI_TOI_DA = { mo_ta: 500, buoi_thuong_lam: 500, can_chuan_bi: 300, nguoi_phu_trach: 100 } as const;

export async function docXemTruoc(rest: Rest, orgId: string): Promise<XemTruoc | null> {
  const r: Kq<XemTruoc | null> = await rest.rpc<XemTruoc | null>("xem_truoc_clb", { p_org: orgId });
  return r.ok ? r.data : null;
}

/** Dòng số chỗ trong hộp chi tiết khi xem trước: chỉ tiêu nếu CLB có giới hạn, không thì sức chứa phòng; trống thì ẩn. */
export function dongSoCho(c: Pick<ClbXemTruoc, "capacity" | "room_capacity">): { khoa: "soChoNhan" | "sucChua"; n: number } | null {
  if (c.capacity) return { khoa: "soChoNhan", n: c.capacity };
  return c.room_capacity ? { khoa: "sucChua", n: c.room_capacity } : null;
}

/** Nhóm theo buổi, giữ thứ tự buổi và thứ tự CLB từ máy chủ; bỏ buổi không còn CLB nào sau khi lọc. */
export function nhomTheoBuoi(d: Pick<XemTruoc, "buoi" | "clb">, chi: ReadonlySet<string> | null) {
  return d.buoi
    .map((b) => ({ ...b, clb: d.clb.filter((c) => c.day_id === b.id && (!chi || chi.has(c.id))) }))
    .filter((b) => b.clb.length > 0);
}

/** Gắn phần giới thiệu và dấu vào CLB của phiếu đăng ký. KHÔNG đổi thứ tự, không chọn sẵn gì. */
export function gopXemTruoc(ds: ClbDangKy[], xt: XemTruoc | null): ClbDangKy[] {
  if (!xt) return ds;
  const theo = new Map(xt.clb.map((c) => [c.id, c]));
  return ds.map((c) => {
    const x = theo.get(c.id);
    if (!x) return c;
    return {
      ...c,
      gioiThieu: { buoi_thuong_lam: x.buoi_thuong_lam, can_chuan_bi: x.can_chuan_bi, nguoi_phu_trach: x.nguoi_phu_trach },
      quanTam: x.quan_tam,
      chuDe: x.chu_de ?? null,
    };
  });
}

/** BT1: chỉ vẽ hình khi có ít nhất một câu lạc bộ đã có chủ đề; cả danh sách cùng một hình trung tính thì không nói lên điều gì. */
export const coHinhChuDe = (ds: readonly (string | null | undefined)[]) => ds.some(laChuDe);

/** Ba dòng giới thiệu từ form của giáo viên; null khi quá dài. */
export function docGioiThieu(f: FormData): ({ mo_ta: string } & GioiThieu) | null {
  const ra = {} as Record<keyof typeof DAI_TOI_DA, string>;
  for (const [k, max] of Object.entries(DAI_TOI_DA) as [keyof typeof DAI_TOI_DA, number][]) {
    const v = f.get(k);
    ra[k] = typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : "";
    if (ra[k].length > max) return null;
  }
  return ra;
}

/** Số CLB chưa có chữ nào để học sinh đọc (mô tả hoặc một trong ba dòng). Chỉ để nhắc, không chặn gì. */
export function soChuaGioiThieu(clb: { id: string; description?: string | null }[], gt: ({ club_id: string } & GioiThieu)[]): number {
  const co = new Set(gt.filter((g) => O_GIOI_THIEU.some((k) => g[k].trim())).map((g) => g.club_id));
  return clb.filter((c) => !c.description?.trim() && !co.has(c.id)).length;
}
