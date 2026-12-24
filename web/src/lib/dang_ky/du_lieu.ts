/**
 * Đọc dữ liệu cho màn hình đăng ký của học sinh (W3-L4), qua `Rest` với token của CHÍNH học sinh: RLS quyết định thấy gì.
 * Học sinh chỉ đọc được phiếu của mình; bộ đếm chỗ chỉ là số đếm (view `club_demand`).
 */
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

export interface DongDemand { club_id: string; chosen: number; capacity: number | null }

export async function docDemand(rest: Rest, termId: string): Promise<Kq<DongDemand[]>> {
  const ids = await rest.select<{ id: string }>("club", `term_id=eq.${termId}&approved=eq.true&select=id`);
  if (!ids.ok) return { ok: false, data: null, errors: ids.errors };
  const ds = (ids.data ?? []).map((x) => x.id);
  if (!ds.length) return { ok: true, data: [], errors: [] };
  return rest.select<DongDemand>("club_demand", `club_id=in.(${ds.join(",")})&select=club_id,chosen,capacity`);
}

/** Học kỳ đang mở của trường (mới nhất); chưa có thì học kỳ mới nhất để nói rõ giai đoạn. */
export async function docTrangDangKy(rest: Rest, orgId: string, chiHocKy?: (phase: HocKy["phase"]) => boolean): Promise<Kq<TrangDangKy | null>> {
  const hk = await rest.select<HocKy>("term", `org_id=eq.${orgId}&select=id,org_id,name,phase,opens_at,closes_at,copied_from&order=created_at.desc&limit=20`);
  if (!hk.ok) return { ok: false, data: null, errors: hk.errors };
  const danh = hk.data ?? [];
  const h = danh.find((x) => x.phase === "OPEN") ?? danh[0];
  if (!h) return { ok: true, data: null, errors: [] };
  // TH1: trang chủ sau công bố không cần buổi, câu lạc bộ hay phiếu đăng ký; bỏ các lần đọc đó.
  if (chiHocKy?.(h.phase)) return { ok: true, errors: [], data: { hocKy: h, ngay: [], clb: [], phieu: dungLaiPhieu([], [], []), trangThai: "none", nopLuc: null, cho: {} } };
  const [ngay, clb, reg] = await Promise.all([
    rest.select<NgayDangKy>("session_day", `term_id=eq.${h.id}&select=id,label&order=label`),
    rest.select<ClbDangKy>("club", `term_id=eq.${h.id}&approved=eq.true&select=id,day_id,name,description,type,room_capacity&order=name`),
    rest.select<{ id: string; status: "draft" | "submitted"; submitted_at: string | null }>("registration", `term_id=eq.${h.id}&select=id,status,submitted_at&limit=1`),
  ]);
  for (const r of [ngay, clb, reg]) if (!r.ok) return { ok: false, data: null, errors: r.errors };
  const dk = reg.data?.[0];
  let pref: { day_id: string; club_id: string; rank: number }[] = [];
  let hc: { day_id: string; club_id: string; medal: Medal; is_default: boolean }[] = [];
  if (dk) {
    const [p, m] = await Promise.all([
      rest.select<{ day_id: string; club_id: string; rank: number }>("preference", `registration_id=eq.${dk.id}&select=day_id,club_id,rank`),
      rest.select<{ day_id: string; club_id: string; medal: Medal; is_default: boolean }>("medal", `registration_id=eq.${dk.id}&select=day_id,club_id,medal,is_default`),
    ]);
    if (!p.ok) return { ok: false, data: null, errors: p.errors };
    if (!m.ok) return { ok: false, data: null, errors: m.errors };
    pref = p.data ?? [];
    hc = m.data ?? [];
  }
  const dem = h.phase === "OPEN" ? await docDemand(rest, h.id) : { ok: true as const, data: [] as DongDemand[], errors: [] };
  const cho = Object.fromEntries(((dem.ok ? dem.data : []) ?? []).map((d) => [d.club_id, { chosen: d.chosen, capacity: d.capacity }]));
  const ds = ngay.data ?? [];
  const dsClb = await ganThuThach(rest, clb.data ?? []);
  return {
    ok: true, errors: [],
    data: {
      hocKy: h, ngay: ds, clb: dsClb, phieu: dungLaiPhieu(ds, pref, hc), trangThai: dk ? dk.status : "none",
      nopLuc: dk?.submitted_at ?? null, cho,
    },
  };
}

/**
 * F3/A3: gắn khung giờ thử thách vào CLB Tuyển chọn (chỉ để hiển thị trong thẻ CLB). RLS chỉ trả thử thách của CLB em đã liệt kê;
 * CLB khác không có khung giờ. Đọc lỗi thì bỏ qua: thẻ CLB không được làm hỏng trang đăng ký.
 */
export async function ganThuThach(rest: Rest, ds: ClbDangKy[]): Promise<ClbDangKy[]> {
  const ids = ds.filter((c) => c.type === "SELECTIVE").map((c) => c.id);
  if (!ids.length) return ds;
  const r = await rest.select<{ club_id: string; opens_at: string; closes_at: string }>("challenge", `club_id=in.(${ids.join(",")})&select=club_id,opens_at,closes_at`);
  if (!r.ok) return ds;
  const theo = new Map((r.data ?? []).map((x) => [x.club_id, { opens_at: x.opens_at, closes_at: x.closes_at }]));
  return ds.map((c) => (theo.has(c.id) ? { ...c, thuThach: theo.get(c.id) } : c));
}
