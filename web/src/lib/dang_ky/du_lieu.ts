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

export interface DongDemand { club_id: string; chosen: number; capacity: number | null }

/**
 * QM2: một lời gọi `dem_cho` (kiểm quyền một lần rồi đếm gộp) thay cho hai lần đọc và view tính quyền trên từng câu lạc bộ.
 * Chưa chạy migration thì Data API báo không có hàm: đọc như cũ.
 */
export async function docDemand(rest: Rest, termId: string, clbDaDoc?: string[]): Promise<Kq<DongDemand[]>> {
  if (clbDaDoc && !clbDaDoc.length) return { ok: true, data: [], errors: [] };
  const gon = await rest.rpc<DongDemand[]>("dem_cho", { p_term: termId });
  if (gon.ok && Array.isArray(gon.data)) return gon;
  if (!gon.ok && gon.errors[0]?.code !== "khong_tim_thay") return gon;
  let ds = clbDaDoc;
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
 * GL6: biết `uid` thì đọc phiếu theo đúng `membership_id` của em. Không lọc thì RLS gọi hàm kiểm quyền trên từng phiếu của cả trường
 * (đo 700 phiếu: 317 ms cho một dòng). RLS vẫn là ranh giới quyền; lọc này chỉ để chỉ mục làm việc.
 */
export async function docTrangDangKy(rest: Rest, orgId: string, chiHocKy?: (phase: HocKy["phase"]) => boolean, uid?: string): Promise<Kq<TrangDangKy | null>> {
  const [hk, toi] = await Promise.all([
    rest.select<HocKy>("term", `org_id=eq.${orgId}&select=id,org_id,name,phase,opens_at,closes_at,copied_from&order=created_at.desc&limit=20`),
    uid ? rest.select<{ id: string }>("membership", `org_id=eq.${orgId}&user_id=eq.${uid}&role=eq.student&select=id&limit=1`) : null,
  ]);
  if (!hk.ok) return { ok: false, data: null, errors: hk.errors };
  const danh = hk.data ?? [];
  const h = danh.find((x) => x.phase === "OPEN") ?? danh[0];
  if (!h) return { ok: true, data: null, errors: [] };
  // TH1: trang chủ sau công bố không cần buổi, câu lạc bộ hay phiếu đăng ký; bỏ các lần đọc đó.
  if (chiHocKy?.(h.phase)) return { ok: true, errors: [], data: { hocKy: h, ngay: [], clb: [], phieu: dungLaiPhieu([], [], []), trangThai: "none", nopLuc: null, cho: {} } };
  const cuaEm = toi?.ok && toi.data?.[0] ? `&membership_id=eq.${toi.data[0].id}` : "";
  const [ngay, clb, reg] = await Promise.all([
    rest.select<NgayDangKy & { weekday?: number | null }>("session_day", `term_id=eq.${h.id}&select=id,label,weekday&order=label`).then((r) => (r.ok && r.data ? { ...r, data: xepTheoThu(r.data) } : r)),
    rest.select<ClbDangKy>("club", `term_id=eq.${h.id}&approved=eq.true&select=id,day_id,name,description,type,room_capacity&order=name`),
    rest.select<{ id: string; status: "draft" | "submitted"; submitted_at: string | null }>("registration", `term_id=eq.${h.id}${cuaEm}&select=id,status,submitted_at&limit=1`),
  ]);
  for (const r of [ngay, clb, reg]) if (!r.ok) return { ok: false, data: null, errors: r.errors };
  const dk = reg.data?.[0];
  const trong = { ok: true as const, data: [], errors: [] };
  const [p, m, dem, dsClb] = await Promise.all([
    dk ? rest.select<{ day_id: string; club_id: string; rank: number }>("preference", `registration_id=eq.${dk.id}&select=day_id,club_id,rank`) : trong,
    dk ? rest.select<{ day_id: string; club_id: string; medal: Medal; is_default: boolean }>("medal", `registration_id=eq.${dk.id}&select=day_id,club_id,medal,is_default`) : trong,
    h.phase === "OPEN" ? docDemand(rest, h.id, (clb.data ?? []).map((c) => c.id)) : { ok: true as const, data: [] as DongDemand[], errors: [] },
    ganThuThach(rest, clb.data ?? []),
  ]);
  if (!p.ok) return { ok: false, data: null, errors: p.errors };
  if (!m.ok) return { ok: false, data: null, errors: m.errors };
  const pref: { day_id: string; club_id: string; rank: number }[] = p.data ?? [];
  const hc: { day_id: string; club_id: string; medal: Medal; is_default: boolean }[] = m.data ?? [];
  const cho = Object.fromEntries(((dem.ok ? dem.data : []) ?? []).map((d) => [d.club_id, { chosen: d.chosen, capacity: d.capacity }]));
  const ds = ngay.data ?? [];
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
