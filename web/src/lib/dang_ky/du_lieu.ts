/**
 * Đọc dữ liệu cho màn hình đăng ký của học sinh (W3-L4), qua `Rest` với token của CHÍNH học sinh: RLS quyết định thấy gì.
 * Học sinh chỉ đọc được phiếu của mình; bộ đếm chỗ chỉ là số đếm (view `club_demand`).
 */
import { xepTheoThu } from "@/lib/hoc_ky/thu_tu_buoi";
import type { Kq, Rest } from "../db/rest";
import type { HocKy } from "../hoc_ky/du_lieu";
import type { Medal } from "../hoc_ky/huy_chuong";
import { dungLaiPhieu, type ClbDangKy, type NgayDangKy, type Phieu } from "../hoc_ky/phieu_dang_ky";

export interface TrangDangKy {
  hocKy: HocKy;
  ngay: NgayDangKy[];
  clb: ClbDangKy[];
  phieu: Phieu;
  trangThai: "none" | "draft" | "submitted";
  nopLuc: string | null;
  cho: Record<string, { chosen: number; capacity: number | null }>;
}

/** Quan hệ lồng của Data API: một-một trả đối tượng (hoặc null), một-nhiều trả mảng. */
type Long<T> = T | T[] | null | undefined;
const mang = <T,>(x: Long<T>): T[] => (Array.isArray(x) ? x : x ? [x] : []);
type HangClb = ClbDangKy & { challenge?: Long<{ opens_at: string; closes_at: string }> };
type HangPhieu = {
  id: string; status: "draft" | "submitted"; submitted_at: string | null;
  preference?: { day_id: string; club_id: string; rank: number; medal?: Long<{ medal: Medal; is_default: boolean }> }[];
};

export interface DongDemand { club_id: string; chosen: number; capacity: number | null }

/**
 * QM2: một lời gọi `dem_cho` (kiểm quyền một lần rồi đếm gộp) thay cho hai lần đọc và view tính quyền trên từng câu lạc bộ.
 * Chưa chạy migration thì Data API báo không có hàm: đọc như cũ.
 */
export async function docDemand(rest: Rest, termId: string, clbDaDoc?: string[] | Promise<string[]>): Promise<Kq<DongDemand[]>> {
  if (Array.isArray(clbDaDoc) && !clbDaDoc.length) return { ok: true, data: [], errors: [] };
  const gon = await rest.rpc<DongDemand[]>("dem_cho", { p_term: termId });
  if (gon.ok && Array.isArray(gon.data)) return gon;
  if (!gon.ok && gon.errors[0]?.code !== "khong_tim_thay") return gon;
  let ds = await clbDaDoc;
  if (!ds) {
    const ids = await rest.select<{ id: string }>("club", `term_id=eq.${termId}&approved=eq.true&select=id`);
    if (!ids.ok) return { ok: false, data: null, errors: ids.errors };
    ds = (ids.data ?? []).map((x) => x.id);
  }
  if (!ds.length) return { ok: true, data: [], errors: [] };
  return rest.select<DongDemand>("club_demand", `club_id=in.(${ds.join(",")})&select=club_id,chosen,capacity`);
}

/**
 * Học kỳ đang mở của trường (mới nhất); chưa có thì học kỳ mới nhất để nói rõ giai đoạn.
 * GL6: biết `em` (membership_id của học sinh) thì đọc phiếu theo đúng em. Không lọc thì RLS gọi hàm kiểm quyền trên từng phiếu của cả trường
 * (đo 700 phiếu: 317 ms cho một dòng). RLS vẫn là ranh giới quyền; lọc này chỉ để chỉ mục làm việc.
 * QM6: phiếu kèm thứ tự và huy chương, câu lạc bộ kèm khung giờ thử thách đọc bằng quan hệ lồng của Data API (RLS vẫn áp trên từng bảng).
 */
export async function docTrangDangKy(rest: Rest, orgId: string, chiHocKy?: (phase: HocKy["phase"]) => boolean, em?: string): Promise<Kq<TrangDangKy | null>> {
  const hk = await rest.select<HocKy>("term", `org_id=eq.${orgId}&select=id,org_id,name,phase,opens_at,closes_at,copied_from&order=created_at.desc&limit=20`);
  if (!hk.ok) return { ok: false, data: null, errors: hk.errors };
  const danh = hk.data ?? [];
  const h = danh.find((x) => x.phase === "OPEN") ?? danh[0];
  if (!h) return { ok: true, data: null, errors: [] };
  // TH1: trang chủ sau công bố không cần buổi, câu lạc bộ hay phiếu đăng ký; bỏ các lần đọc đó.
  if (chiHocKy?.(h.phase)) return { ok: true, errors: [], data: { hocKy: h, ngay: [], clb: [], phieu: dungLaiPhieu([], [], []), trangThai: "none", nopLuc: null, cho: {} } };
  const cuaEm = em ? `&membership_id=eq.${em}` : "";
  const docClb = rest.select<HangClb>("club", `term_id=eq.${h.id}&approved=eq.true&select=id,day_id,name,description,type,room_capacity,challenge(opens_at,closes_at)&order=name`);
  const [ngay, clb, reg, dem] = await Promise.all([
    rest.select<NgayDangKy & { weekday?: number | null }>("session_day", `term_id=eq.${h.id}&select=id,label,weekday&order=label`).then((r) => (r.ok && r.data ? { ...r, data: xepTheoThu(r.data) } : r)),
    docClb,
    rest.select<HangPhieu>("registration", `term_id=eq.${h.id}${cuaEm}&select=id,status,submitted_at,preference(day_id,club_id,rank,medal(medal,is_default))&limit=1`),
    h.phase === "OPEN" ? docDemand(rest, h.id, docClb.then((r) => (r.data ?? []).map((c) => c.id))) : null, // LG12: đi cùng lúc, không chờ danh sách câu lạc bộ
  ]);
  for (const r of [ngay, clb, reg]) if (!r.ok) return { ok: false, data: null, errors: r.errors };
  const dk = reg.data?.[0];
  const pref = dk?.preference ?? [];
  const hc = pref.flatMap((x) => mang(x.medal).map((m) => ({ day_id: x.day_id, club_id: x.club_id, ...m })));
  const cho = Object.fromEntries(((dem?.ok ? dem.data : []) ?? []).map((d) => [d.club_id, { chosen: d.chosen, capacity: d.capacity }]));
  const ds = ngay.data ?? [];
  return {
    ok: true, errors: [],
    data: {
      hocKy: h, ngay: ds, clb: ganThuThach(clb.data ?? []), phieu: dungLaiPhieu(ds, pref, hc), trangThai: dk ? dk.status : "none",
      nopLuc: dk?.submitted_at ?? null, cho,
    },
  };
}

/**
 * F3/A3: gắn khung giờ thử thách vào CLB Tuyển chọn (chỉ để hiển thị trong thẻ CLB). RLS chỉ trả thử thách của CLB em đã liệt kê;
 * CLB khác không có khung giờ.
 */
export function ganThuThach(ds: HangClb[]): ClbDangKy[] {
  return ds.map(({ challenge, ...c }) => {
    const t = mang(challenge)[0];
    return t && c.type === "SELECTIVE" ? { ...c, thuThach: { opens_at: t.opens_at, closes_at: t.closes_at } } : c;
  });
}
