/**
 * Đọc/ghi dữ liệu học kỳ qua `Rest` (RLS quyết quyền) và các hàm THUẦN dựng dữ liệu hiển thị / xuất.
 * Không có thao tác nào ở đây bỏ qua RLS; mọi chuyển giai đoạn đi qua hàm SQL `chuyen_giai_doan`.
 */
import { cache } from "react";
import { xepTheoThu } from "@/lib/hoc_ky/thu_tu_buoi";
import type { GiaiDoan, LoaiClb } from "./giai_doan";
import { GIAI_DOAN } from "./giai_doan";
import type { Medal } from "./huy_chuong";
import { chonTheoDanhSach, type Kq, type Loi, type Rest } from "../db/rest";
import type { DauVaoXuat, NguyenVongXuat } from "./xuat_so_nhap";
import { banDoDiem, type HangDiem } from "../thu_thach/diem";

/** Giới hạn dòng điểm đọc cho một lần xuất (PostgREST còn có `max_rows` riêng của dự án). */
const TOI_DA_DIEM = 20000;

export interface Org { id: string; name: string; slug: string; status: string }
export interface HocKy { id: string; org_id: string; name: string; phase: GiaiDoan; opens_at: string | null; closes_at: string | null; copied_from: string | null }
export interface Buoi { id: string; term_id: string; label: string; weekday: number | null }
export interface Clb {
  id: string; term_id: string; day_id: string; name: string; description: string; type: LoaiClb; capacity: number | null;
  room_capacity: number | null; min_members: number | null; max_groups: number | null; approved: boolean; setup_answers: Record<string, unknown>;
}
export interface NhanSu { club_id: string; user_id: string }
export interface NhomDuTru { id: string; term_id: string; name: string; club_id: string | null }

export type TinhTrangNhom = { loai: "chua_gan" } | { loai: "giu" | "nhieu_hon_cho"; clb: string; cho: number };

/** DR1: nhóm chỉ giữ chỗ khi gắn với một CLB có chỉ tiêu. Nhiều thành viên hơn chỗ thì xếp thử có thể dừng lại. */
export function tinhTrangNhom(nhom: Pick<NhomDuTru, "club_id">, soThanhVien: number, clb: Clb[]): TinhTrangNhom {
  const c = clb.find((x) => x.id === nhom.club_id);
  if (!c || c.type === "FREE" || c.capacity === null) return { loai: "chua_gan" };
  return { loai: soThanhVien > c.capacity ? "nhieu_hon_cho" : "giu", clb: c.name, cho: c.capacity };
}
export interface ThanhVienGv { user_id: string; name: string }

const sach = (s: string) => encodeURIComponent(s);

/** LG12: trường mà `requirePortal` đã đọc kèm danh sách thành viên trong CHÍNH yêu cầu này (React `cache`), để không hỏi lại lần nữa. */
const truongDaBiet = cache(() => new Map<string, Org>());
export const ghiNhoTruong = (o: Org) => { truongDaBiet().set(o.slug, o); };

/** QM1-c: khung và trang cùng hỏi một trường thì chỉ một lời gọi (khoá: cùng máy khách `layPhien` và cùng slug). */
export const docOrg = cache(async (rest: Rest, slug: string): Promise<Kq<Org | null>> => {
  const co = truongDaBiet().get(slug);
  if (co) return { ok: true, data: co, errors: [] };
  const r = await rest.select<Org>("organization", `slug=eq.${sach(slug)}&select=id,name,slug,status&limit=1`);
  return r.ok ? { ok: true, data: r.data?.[0] ?? null, errors: [] } : { ok: false, data: null, errors: r.errors };
});

export const docDanhSachHocKy = (rest: Rest, orgId: string) =>
  rest.select<HocKy>("term", `org_id=eq.${orgId}&select=id,org_id,name,phase,opens_at,closes_at,copied_from&order=created_at.desc`);

export async function docHocKy(rest: Rest, termId: string): Promise<Kq<HocKy | null>> {
  const r = await rest.select<HocKy>("term", `id=eq.${sach(termId)}&select=id,org_id,name,phase,opens_at,closes_at,copied_from&limit=1`);
  return r.ok ? { ok: true, data: r.data?.[0] ?? null, errors: [] } : { ok: false, data: null, errors: r.errors };
}

export interface ChiTiet {
  buoi: Buoi[]; clb: Clb[]; nhanSu: NhanSu[]; nhom: NhomDuTru[]; soThanhVienNhom: Record<string, number>;
  /** DR1: thành viên từng nhóm (mã học sinh), để quản trị bớt được. */
  thanhVienNhom: Record<string, { id: string; ma: string }[]>;
  giaoVien: ThanhVienGv[]; soHocSinhActive: number;
}

/** Mọi bảng của một học kỳ (admin). Lỗi bất kỳ -> trả lỗi đầu tiên. */
export async function docChiTiet(rest: Rest, term: HocKy): Promise<Kq<ChiTiet>> {
  const q = `term_id=eq.${term.id}`;
  const locHs = `org_id=eq.${term.org_id}&role=eq.student`;
  const [buoi, clb, nhom, thanhVienNhom, soHs, gv] = await Promise.all([
    rest.select<Buoi>("session_day", `${q}&select=id,term_id,label,weekday&order=label`).then((r) => (r.ok && r.data ? { ...r, data: xepTheoThu(r.data) } : r)),
    rest.select<Clb>("club", `${q}&select=id,term_id,day_id,name,description,type,capacity,room_capacity,min_members,max_groups,approved,setup_answers&order=name`),
    rest.select<NhomDuTru>("reserve_group", `${q}&select=id,term_id,name,club_id&order=name`),
    rest.select<{ group_id: string; membership_id: string }>("reserve_member", `${q}&select=group_id,membership_id`),
    // QM3: trang chỉ cần SỐ học sinh, không cần tải cả trường.
    rest.dem("membership", `${locHs}&status=eq.active&select=id`),
    rest.select<{ user_id: string }>("membership", `org_id=eq.${term.org_id}&role=eq.club_staff&status=eq.active&select=user_id`),
  ]);
  for (const r of [buoi, clb, nhom, thanhVienNhom, gv]) if (!r.ok) return { ok: false, data: null, errors: r.errors };
  // Mã học sinh chỉ cần cho thành viên nhóm dự trữ. Data API không trả số đếm thì đọc cả danh sách như cũ.
  type Hs = { id: string; student_code: string | null; status?: string };
  const trongNhom = [...new Set((thanhVienNhom.data ?? []).map((m) => m.membership_id))];
  const ids = (clb.data ?? []).map((c) => c.id);
  const userIds = [...new Set([...(gv.data ?? []).map((g) => g.user_id)])];
  // LG12: ba lần đọc này không cần nhau nên đi cùng lúc.
  const [hs, staff, ten] = await Promise.all([
    soHs.ok
      ? chonTheoDanhSach<Hs>(rest, "membership", "id", trongNhom, `${locHs}&select=id,student_code`)
      : rest.select<Hs>("membership", `${locHs}&select=id,student_code,status`),
    ids.length ? rest.select<NhanSu>("club_staff", `club_id=in.(${ids.join(",")})&select=club_id,user_id`) : Promise.resolve({ ok: true as const, data: [] as NhanSu[], errors: [] as Loi[] }),
    chonTheoDanhSach<{ user_id: string; full_name: string }>(rest, "profile", "user_id", userIds, "select=user_id,full_name"),
  ]);
  if (!hs.ok) return { ok: false, data: null, errors: hs.errors };
  if (!staff.ok) return { ok: false, data: null, errors: staff.errors };
  const tenCua = new Map((ten.ok ? ten.data ?? [] : []).map((p) => [p.user_id, p.full_name]));
  // GL4: giáo viên đăng nhập bằng mã email không có hồ sơ tên; hàm này trả tên hoặc email (chỉ quản trị). Chưa có hàm thì giữ cách cũ.
  if (userIds.some((u) => !tenCua.get(u))) {
    const ns = await rest.rpc<{ user_id: string; ten: string }[]>("ten_nhan_su", { p_org: term.org_id });
    for (const x of ns.ok && Array.isArray(ns.data) ? ns.data : []) if (!tenCua.get(x.user_id)) tenCua.set(x.user_id, x.ten);
  }
  const dem: Record<string, number> = {};
  for (const m of thanhVienNhom.data ?? []) dem[m.group_id] = (dem[m.group_id] ?? 0) + 1;
  const maHs = new Map((hs.data ?? []).map((h) => [h.id, h.student_code ?? h.id.slice(0, 8)]));
  const thanhVien: Record<string, { id: string; ma: string }[]> = {};
  for (const m of thanhVienNhom.data ?? []) (thanhVien[m.group_id] ??= []).push({ id: m.membership_id, ma: maHs.get(m.membership_id) ?? m.membership_id.slice(0, 8) });
  for (const ds of Object.values(thanhVien)) ds.sort((a, b) => a.ma.localeCompare(b.ma));
  return {
    ok: true, errors: [],
    data: {
      buoi: buoi.data ?? [], clb: clb.data ?? [], nhanSu: staff.data ?? [], nhom: nhom.data ?? [], soThanhVienNhom: dem, thanhVienNhom: thanhVien,
      giaoVien: userIds.map((u) => ({ user_id: u, name: tenCua.get(u) || u.slice(0, 8) })), soHocSinhActive: soHs.ok ? soHs.data! : (hs.data ?? []).filter((h) => h.status === "active").length,
    },
  };
}

// ------------------------------------------------------------------ chuyển giai đoạn
export interface KetQuaKiemTra { phase: GiaiDoan; warnings: Loi[] }

export const kiemTraChuyen = (rest: Rest, termId: string, den: GiaiDoan) =>
  rest.rpc<KetQuaKiemTra>("kiem_tra_chuyen", { p_term: termId, p_to: den });
export const chuyenGiaiDoan = (rest: Rest, termId: string, den: GiaiDoan) =>
  rest.rpc<KetQuaKiemTra>("chuyen_giai_doan", { p_term: termId, p_to: den });
export const saoChepHocKy = (rest: Rest, nguonId: string, ten: string) =>
  rest.rpc<{ term_id: string; days: number; clubs: number; staff: number; reserve_groups: number }>("sao_chep_hoc_ky", { p_src: nguonId, p_name: ten });

/** Các giai đoạn có thể đi tới từ `g` (bảng của `giai_doan.ts`, một nguồn sự thật), theo thứ tự hiển thị: tiến trước, lùi sau. */
export function buocTiep(g: GiaiDoan): { tien: GiaiDoan | null; lui: GiaiDoan | null } {
  const i = GIAI_DOAN.indexOf(g);
  return { tien: i + 1 < GIAI_DOAN.length ? GIAI_DOAN[i + 1] : null, lui: g === "PRECHECK" ? "SETUP" : null };
}

// ------------------------------------------------------------------ mã học sinh dán vào (nhóm dự trữ)
export const MA_HS = /^[A-Za-z0-9._-]{1,64}$/;
export const TOI_DA_MA_DAN = 2000;

/** Tách văn bản dán thành danh sách mã (dòng, dấu phẩy, chấm phẩy, tab), bỏ trống và trùng. Mã sai dạng đi vào `sai`. */
export function tachMaHocSinh(vanBan: string): { ma: string[]; sai: string[]; qua: boolean } {
  const tho = vanBan.split(/[\n\r,;\t]+/).map((x) => x.trim()).filter(Boolean);
  const ma: string[] = [];
  const sai: string[] = [];
  const thay = new Set<string>();
  for (const x of tho.slice(0, TOI_DA_MA_DAN)) {
    if (!MA_HS.test(x)) { if (!sai.includes(x)) sai.push(x); continue; }
    if (!thay.has(x)) { thay.add(x); ma.push(x); }
  }
  return { ma, sai, qua: tho.length > TOI_DA_MA_DAN };
}

// ------------------------------------------------------------------ xuất Sổ nhập
interface HangHs { id: string; user_id: string; student_code: string | null; class_name: string | null }
interface HangPhieu { id: string; membership_id: string }
interface HangNv { registration_id: string; day_id: string; club_id: string; rank: number }
interface HangHc { registration_id: string; club_id: string; medal: Medal; is_default: boolean }

export interface NguonXuat {
  buoi: Buoi[]; clb: Clb[]; hocSinh: HangHs[]; ten: Map<string, string>;
  phieu: HangPhieu[]; nguyenVong: HangNv[]; huyChuong: HangHc[];
  /** `${membership_id}:${club_id}` -> điểm thử thách (0–10), từ bảng `score` (W4-L4, `banDoDiem`). Không có điểm = không thi. */
  diem?: Map<string, number>;
  /** Điểm đạt của thử thách theo CLB (W4): nguồn DUY NHẤT của điểm sàn khi CLB có thử thách (khớp `setup_answers.diem_san` qua trigger SQL). */
  diemDat?: Map<string, number>;
  /** DR1: cặp (CLB, học sinh) của các nhóm dự trữ đã gắn CLB. Không có cặp nào thì đầu vào động cơ y hệt trước. */
  giuCho?: { club_id: string; membership_id: string }[];
}

/** Ghép các hàng đọc được thành `DauVaoXuat` cho `dungBanMau`. Chỉ phiếu ĐÃ NỘP vào danh sách nguyện vọng. */
/** Mã CLB trong Sổ nhập: CLB001... theo (buổi, tên), như kiosk tự sinh, thay vì uuid dài. Trả club id -> mã. */
export function maClbXuat(n: Pick<NguonXuat, "buoi" | "clb">): Map<string, string> {
  const thuTuBuoi = new Map(n.buoi.map((b) => [b.id, b.label]));
  return new Map(
    [...n.clb]
      .sort((a, b) => (thuTuBuoi.get(a.day_id) ?? "").localeCompare(thuTuBuoi.get(b.day_id) ?? "") || a.name.localeCompare(b.name))
      .map((c, i) => [c.id, `CLB${String(i + 1).padStart(3, "0")}`]),
  );
}

export function ghepDauVaoXuat(n: NguonXuat): DauVaoXuat {
  const ngayCua = new Map(n.clb.map((c) => [c.id, c.day_id]));
  const maClb = maClbXuat(n);
  const nhanNgay = new Map(n.buoi.map((b) => [b.id, b.label]));
  const phieuCua = new Map(n.phieu.map((p) => [p.membership_id, p.id]));
  const hc = new Map(n.huyChuong.map((m) => [`${m.registration_id}:${m.club_id}`, m.medal]));
  const nvTheoPhieu = new Map<string, HangNv[]>();
  for (const v of n.nguyenVong) nvTheoPhieu.set(v.registration_id, [...(nvTheoPhieu.get(v.registration_id) ?? []), v]);
  const maHs = new Map(n.hocSinh.map((h) => [h.id, h.student_code ?? h.id]));
  const tuDo = new Set(n.clb.filter((c) => c.type === "FREE").map((c) => c.id));
  // Chỉ học sinh đang học và CLB có chỉ tiêu: CLB Tự do luôn còn chỗ nên không giữ.
  const giuCho = (n.giuCho ?? []).flatMap((g) => {
    const clb = maClb.get(g.club_id);
    const hs = maHs.get(g.membership_id);
    return clb && hs && !tuDo.has(g.club_id) ? [{ clb, hs }] : [];
  });
  return {
    ...(giuCho.length ? { giuCho } : {}),
    days: [...n.buoi].sort((a, b) => a.label.localeCompare(b.label)).map((b) => b.label),
    clubs: n.clb.map((c) => ({
      code: maClb.get(c.id) ?? c.id, name: c.name, day: nhanNgay.get(c.day_id) ?? "", type: c.type, capacity: c.type === "FREE" ? null : c.capacity,
      floorScore: c.type === "SELECTIVE" ? (n.diemDat?.get(c.id) ?? (Number((c.setup_answers as { diem_san?: unknown }).diem_san ?? NaN) || 0)) : null,
      room: null, roomCapacity: c.room_capacity,
    })),
    students: n.hocSinh.map((h) => {
      const pid = phieuCua.get(h.id);
      const etNgay = (v: HangNv) => nhanNgay.get(ngayCua.get(v.club_id) ?? "") ?? "";
      // Hạng tính trong từng buổi: sắp theo (buổi, hạng) để mỗi buổi giữ đúng thứ tự em xếp.
      const nv = [...(pid ? nvTheoPhieu.get(pid) ?? [] : [])].sort((a, b) => etNgay(a).localeCompare(etNgay(b)) || a.rank - b.rank);
      const preferences: NguyenVongXuat[] = nv.map((v) => {
        const diem = n.diem?.get(`${h.id}:${v.club_id}`);
        return {
          day: nhanNgay.get(ngayCua.get(v.club_id) ?? "") ?? "", club: maClb.get(v.club_id) ?? v.club_id, takesChallenge: diem !== undefined,
          score: diem ?? null, medal: pid ? hc.get(`${pid}:${v.club_id}`) ?? null : null,
        };
      });
      return { code: h.student_code ?? h.id, name: n.ten.get(h.user_id) ?? "", className: h.class_name ?? "", preferences };
    }),
  };
}

/** Đọc mọi thứ cần cho Sổ nhập (admin). */
export async function docNguonXuat(rest: Rest, term: HocKy): Promise<Kq<NguonXuat>> {
  // W4-L4 FIX 2: chốt các lượt thử thách đã quá hạn mà chưa nộp (chấm từ bài đã lưu) TRƯỚC khi đọc điểm, để em bỏ dở không bị xuất như "không thi".
  // Chỉ quản trị trường chạy được và chỉ trong giai đoạn còn chấm; lỗi quyền thì các lần đọc dưới đây cũng từ chối.
  await rest.rpc("chot_qua_han_hoc_ky", { p_term: term.id });
  const q = `term_id=eq.${term.id}`;
  const [buoi, clb, hs, phieu, nv, hc] = await Promise.all([
    rest.select<Buoi>("session_day", `${q}&select=id,term_id,label,weekday`).then((r) => (r.ok && r.data ? { ...r, data: xepTheoThu(r.data) } : r)),
    rest.select<Clb>("club", `${q}&select=id,term_id,day_id,name,description,type,capacity,room_capacity,min_members,max_groups,approved,setup_answers`),
    rest.select<HangHs>("membership", `org_id=eq.${term.org_id}&role=eq.student&status=eq.active&select=id,user_id,student_code,class_name`),
    rest.select<HangPhieu>("registration", `${q}&status=eq.submitted&select=id,membership_id`),
    rest.select<HangNv>("preference", `${q}&select=registration_id,day_id,club_id,rank`),
    rest.select<HangHc>("medal", `${q}&select=registration_id,club_id,medal,is_default`),
  ]);
  for (const r of [buoi, clb, hs, phieu, nv, hc]) if (!r.ok) return { ok: false, data: null, errors: r.errors };
  const uids = [...new Set((hs.data ?? []).map((h) => h.user_id))];
  const ten = await chonTheoDanhSach<{ user_id: string; full_name: string }>(rest, "profile", "user_id", uids, "select=user_id,full_name");
  if (!ten.ok) return { ok: false, data: null, errors: ten.errors };
  // GL4: học sinh trong danh sách trường không có hồ sơ (DT2), tên nằm ở roster_entry. Hồ sơ có tên thì ưu tiên hồ sơ.
  const ds = await rest.select<{ claimed_by: string; full_name: string }>("roster_entry", `org_id=eq.${term.org_id}&claimed_by=not.is.null&select=claimed_by,full_name`);
  if (!ds.ok) return { ok: false, data: null, errors: ds.errors };
  const tenHs = new Map((ds.data ?? []).map((r) => [r.claimed_by, r.full_name]));
  for (const p of ten.data ?? []) if (p.full_name) tenHs.set(p.user_id, p.full_name);
  const nop = new Set((phieu.data ?? []).map((p) => p.id));
  const dsChon = (clb.data ?? []).filter((c) => c.type === "SELECTIVE").map((c) => c.id);
  const tt = dsChon.length ? await rest.select<{ id: string; club_id: string; pass_mark: number }>("challenge", `club_id=in.(${dsChon.join(",")})&select=id,club_id,pass_mark`) : { ok: true as const, data: [], errors: [] as Loi[] };
  if (!tt.ok) return { ok: false, data: null, errors: tt.errors };
  const idTt = (tt.data ?? []).map((x) => x.id);
  const sc = idTt.length ? await rest.select<HangDiem>("score", `challenge_id=in.(${idTt.join(",")})&select=challenge_id,membership_id,final_score&limit=${TOI_DA_DIEM}`) : { ok: true as const, data: [], errors: [] as Loi[] };
  if (!sc.ok) return { ok: false, data: null, errors: sc.errors };
  // DR1: nhóm dự trữ đã gắn CLB và thành viên của chúng (chỉ quản trị đọc được). Không gắn nhóm nào thì không đọc bảng thành viên.
  const nhom = await rest.select<{ id: string; club_id: string }>("reserve_group", `${q}&club_id=not.is.null&select=id,club_id`);
  if (!nhom.ok) return { ok: false, data: null, errors: nhom.errors };
  const clbCuaNhom = new Map((nhom.data ?? []).map((g) => [g.id, g.club_id]));
  const tv = clbCuaNhom.size
    ? await rest.select<{ group_id: string; membership_id: string }>("reserve_member", `group_id=in.(${[...clbCuaNhom.keys()].join(",")})&select=group_id,membership_id`)
    : { ok: true as const, data: [], errors: [] as Loi[] };
  if (!tv.ok) return { ok: false, data: null, errors: tv.errors };
  const giuCho = (tv.data ?? []).flatMap((m) => {
    const club_id = clbCuaNhom.get(m.group_id);
    return club_id ? [{ club_id, membership_id: m.membership_id }] : [];
  });
  return {
    ok: true, errors: [],
    data: {
      giuCho,
      buoi: buoi.data ?? [], clb: clb.data ?? [], hocSinh: hs.data ?? [], ten: tenHs,
      phieu: phieu.data ?? [], nguyenVong: (nv.data ?? []).filter((v) => nop.has(v.registration_id)),
      huyChuong: (hc.data ?? []).filter((m) => nop.has(m.registration_id)),
      diem: banDoDiem(tt.data ?? [], sc.data ?? []),
      diemDat: new Map((tt.data ?? []).map((x) => [x.club_id, x.pass_mark])),
    },
  };
}

/**
 * GL5: số bài thử thách ĐÃ NỘP mà CHƯA CÓ ĐIỂM của CLB Tuyển chọn em vẫn đang chọn. Kiosk từ chối "Chốt và xếp" khi còn bài chưa
 * có điểm (`dk_thieu_diem`); nếu web xếp luôn thì động cơ coi em là "không thi" và loại em khỏi CLB đó.
 */
export async function demBaiChuaCham(rest: Rest, n: NguonXuat): Promise<Kq<number>> {
  const dsChon = n.clb.filter((c) => c.type === "SELECTIVE").map((c) => c.id);
  const tt = await chonTheoDanhSach<{ id: string; club_id: string }>(rest, "challenge", "club_id", dsChon, "select=id,club_id");
  if (!tt.ok) return { ok: false, data: null, errors: tt.errors };
  const clbCua = new Map((tt.data ?? []).map((x) => [x.id, x.club_id]));
  const bai = await chonTheoDanhSach<{ challenge_id: string; membership_id: string }>(
    rest, "attempt", "challenge_id", [...clbCua.keys()], "submitted_at=not.is.null&select=challenge_id,membership_id");
  if (!bai.ok) return { ok: false, data: null, errors: bai.errors };
  const phieuCua = new Map(n.phieu.map((p) => [p.id, p.membership_id]));
  const dangChon = new Set(n.nguyenVong.map((v) => `${phieuCua.get(v.registration_id)}:${v.club_id}`));
  const thieu = new Set<string>();
  for (const b of bai.data ?? []) {
    const k = `${b.membership_id}:${clbCua.get(b.challenge_id)}`;
    if (dangChon.has(k) && !n.diem?.has(k)) thieu.add(k);
  }
  return { ok: true, data: thieu.size, errors: [] };
}

export interface DongTienDo { lop: string; da_nop: number; nhap: number; chua_bat_dau: number; tong: number }
export const docTienDo = (rest: Rest, termId: string) => rest.rpc<{ lop: DongTienDo[] }>("tien_do_dang_ky", { p_term: termId });
/** NM15: lần bấm nhắc gần nhất của học kỳ, đọc từ nhật ký (RLS: chỉ quản trị trường đọc được). */
export async function docLucNhac(rest: Rest, termId: string): Promise<string | null> {
  const r = await rest.select<{ at: string }>("audit_log", `action=eq.nhac_dang_ky&entity_id=eq.${encodeURIComponent(termId)}&select=at&order=at.desc&limit=1`);
  return r.ok ? r.data?.[0]?.at ?? null : null;
}
export const nhacDangKy = (rest: Rest, termId: string) => rest.rpc<{ da_nhac: number }>("nhac_dang_ky", { p_term: termId });
