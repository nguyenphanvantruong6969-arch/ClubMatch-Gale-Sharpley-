"use server";
import { redirect } from "next/navigation";
import { getTranslations } from "@/i18n/dich_may_chu";
import { layPhien } from "@/lib/auth/phien";
import type { Rest } from "@/lib/db/rest";
import { coBuoi, KHOA_TIN, LY_DO_MAX, soanTin, type LoaiTin, type MauTin } from "@/lib/phan_bo/buoi_nghi";
import { BUOI_MAX, docBuoi, docNhatKy, docSuKien, SU_KIEN_MAX, VAI_TRO_BAN } from "@/lib/phan_bo/cong_cu_clb";
import { docForm, NGAY_ISO } from "@/lib/phan_bo/diem_danh";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { chuanXuongDong } from "@/lib/thong_bao_clb/du_lieu";
import { quaNhip } from "@/lib/bao_mat/nhip";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/cong-cu-clb";

/** QL3..QL6: mọi form không cần JavaScript. Trang quay về được dựng lại từ các phần đã kiểm, không nhận đường dẫn tự do. */
const chu = (f: FormData, k: string) => (typeof f.get(k) === "string" ? chuanXuongDong(f.get(k) as string).trim() : "");

function duongVe(f: FormData): string {
  const locale = chu(f, "locale");
  const org = chu(f, "org");
  const trang = chu(f, "trang");
  const term = chu(f, "term");
  const club = chu(f, "club");
  const id = chu(f, "id");
  const ngay = chu(f, "ngay");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const admin = UUID.test(term) && chu(f, "ve") === "a";
  const hoc = admin ? `/a/${org}/hoc-ky/${term}` : `/t/${org}`;
  const c = UUID.test(club) ? club : "";
  const theo: Record<string, string> = {
    buoi: `${hoc}/diem-danh/${c}`,
    thongBao: `${hoc}/thong-bao-clb/${c}`,
    ban: `/s/${org}/ban-can-su`,
    suKien: `${hoc}/su-kien`,
    chiTiet: `${hoc}/su-kien/${UUID.test(id) ? id : ""}`,
    suKienHs: `/s/${org}/su-kien`,
  };
  const duong = hrefCong(locale, theo[trang] ?? `/t/${org}`);
  // Trang điểm danh và trang ban cán sự giữ đúng ngày đang xem.
  if (trang === "buoi" && NGAY_ISO.test(ngay)) return `${duong}?ngay=${ngay}`;
  if (trang === "ban" && c) return `${duong}?clb=${c}${NGAY_ISO.test(ngay) ? `&ngay=${ngay}` : ""}`;
  return duong;
}

const noiFlash = (ve: string, url: string) => (ve.includes("?") ? `${ve}&${url.slice(url.indexOf("?") + 1)}` : url);
const loi = (ve: string, code: string, params: Record<string, string | number> = {}) => noiFlash(ve, urlVoiFlash("", { loi: { code, params } }));

async function goi(ve: string, ham: (rest: Rest) => ReturnType<Rest["rpc"]>, ok: string | ((d: unknown) => string), thamSo?: (d: unknown) => Record<string, unknown>): Promise<never> {
  const p = await layPhien();
  if ("loi" in p) redirect(loi(ve, p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh"));
  const r = await ham(p.rest);
  if (!r.ok) redirect(loi(ve, r.errors[0]?.code ?? "loi_chung", r.errors[0]?.params as Record<string, string | number> ?? {}));
  redirect(noiFlash(ve, urlVoiFlash("", { ok: typeof ok === "string" ? ok : ok(r.data), params: thamSo?.(r.data) })));
}

const soEm = (d: unknown) => ({ n: (d as { so_em?: number; so_nhan?: number } | null)?.so_em ?? (d as { so_nhan?: number } | null)?.so_nhan ?? 0 });

export async function ghiBuoiAction(f: FormData) {
  const ve = duongVe(f);
  const club = chu(f, "club");
  const b = docBuoi(f);
  if (!UUID.test(club) || !b) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("ghi_buoi", { p_club: club, ...b }), "daGhiBuoi");
}

export async function datBanCanSuAction(f: FormData) {
  const ve = duongVe(f);
  const club = chu(f, "club");
  const ms = chu(f, "ms");
  const vai = chu(f, "vai_tro");
  const bo = chu(f, "bo") === "1";
  if (!UUID.test(club) || !UUID.test(ms) || (!bo && !(VAI_TRO_BAN as readonly string[]).includes(vai))) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("dat_ban_can_su", { p_club: club, p_ms: ms, p_vai_tro: bo ? null : vai }), bo ? "daBoBanCanSu" : "daDatBanCanSu");
}

export async function diemDanhHoAction(f: FormData) {
  const ve = duongVe(f);
  const club = chu(f, "club");
  const ngay = chu(f, "ngay");
  const marks = docForm(f.entries());
  if (!UUID.test(club) || !NGAY_ISO.test(ngay) || !marks) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("diem_danh_ho", { p_club: club, p_ngay: ngay, p_marks: marks }), "daLuuDiemDanh", soEm);
}

/**
 * BN1: báo nghỉ, sinh hoạt lại, đổi phòng. Tin gửi học sinh dựng ở đây từ `messages/vi.json` (ngôn ngữ của trường) và tên
 * câu lạc bộ đọc từ cơ sở dữ liệu; SQL gửi tin và đổi dữ liệu trong cùng một giao dịch.
 */
async function buoiDoi(f: FormData, loai: LoaiTin) {
  const ve = duongVe(f);
  const club = chu(f, "club");
  const ngay = chu(f, "ngay");
  const giaTri = loai === "phong" ? chu(f, "phong") : chu(f, "ly_do");
  if (!UUID.test(club) || !NGAY_ISO.test(ngay) || (loai === "phong" ? giaTri === "" || giaTri.length > BUOI_MAX.diaDiem : giaTri.length > LY_DO_MAX)) {
    redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  }
  const p = await layPhien();
  if ("loi" in p) redirect(loi(ve, p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh"));
  const c = await p.rest.select<{ name: string }>("club", `id=eq.${club}&select=name`);
  const ten = c.ok ? c.data?.[0]?.name : undefined;
  if (!ten) redirect(loi(ve, loiDauVao(DUONG, "khong_du_quyen").code));
  if (loai !== "mo") {
    // Một lần bấm nhắn cả câu lạc bộ, nên từ chối ngày không có buổi cả ở đây chứ không chỉ ẩn nút.
    const nk = await docNhatKy(p.rest, club);
    if (!nk.ok || !nk.data) redirect(loi(ve, nk.errors[0]?.code ?? "loi_chung"));
    if (!coBuoi(nk.data, ngay)) redirect(loi(ve, loiDauVao(DUONG, "ngay_khong_co_buoi").code));
  }
  const t = await getTranslations({ locale: "vi", namespace: "buoiNghi" });
  const mau = Object.fromEntries(KHOA_TIN.map((k) => [k, t.raw(`tin.${k}`) as string])) as MauTin;
  const tin = soanTin(mau, loai, { clb: ten, ngay, giaTri });
  const chung = { p_club: club, p_ngay: ngay, p_tieu_de: tin.tieuDe, p_noi_dung: tin.noiDung };
  type Kq = { da_gui: boolean; so_nhan: number };
  const n = (d: unknown) => ({ n: (d as Kq).so_nhan });
  const ok = (ma: string, khong: string) => (d: unknown) => ((d as Kq).da_gui ? ma : khong);
  if (loai === "nghi") await goi(ve, (r) => r.rpc("bao_nghi_buoi", { ...chung, p_ly_do: giaTri }), ok("daBaoNghi", "buoiKhongDoi"), n);
  if (loai === "mo") await goi(ve, (r) => r.rpc("mo_lai_buoi", chung), ok("daMoLaiBuoi", "daGoNghi"), n);
  await goi(ve, (r) => r.rpc("bao_doi_phong", { ...chung, p_dia_diem: giaTri }), ok("daDoiPhong", "buoiKhongDoi"), n);
}

export async function baoNghiAction(f: FormData) {
  await buoiDoi(f, "nghi");
}

export async function moLaiBuoiAction(f: FormData) {
  await buoiDoi(f, "mo");
}

export async function doiPhongAction(f: FormData) {
  await buoiDoi(f, "phong");
}

/** Giáo viên xoá một buổi chỉ do ban cán sự ghi. */
export async function xoaBuoiHoAction(f: FormData) {
  const ve = duongVe(f);
  const club = chu(f, "club");
  const ngay = chu(f, "ngay");
  if (!UUID.test(club) || !NGAY_ISO.test(ngay)) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("xoa_buoi_ho", { p_club: club, p_ngay: ngay }), "daXoaBuoi");
}

export async function guiNhapAction(f: FormData) {
  const ve = duongVe(f);
  const club = chu(f, "club");
  if (!UUID.test(club)) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("gui_nhap_thong_bao", { p_club: club, p_tieu_de: chu(f, "tieu_de"), p_noi_dung: chu(f, "noi_dung") }), "daGuiNhap");
}

/** Giáo viên gửi hoặc bỏ nháp (`gui=1` là gửi); tác giả rút nháp của mình. */
export async function duyetNhapAction(f: FormData) {
  const ve = duongVe(f);
  const id = chu(f, "nhap");
  const gui = chu(f, "gui") === "1";
  if (!UUID.test(id)) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("duyet_nhap_thong_bao", { p_id: id, p_gui: gui, p_tieu_de: chu(f, "tieu_de"), p_noi_dung: chu(f, "noi_dung") }),
    gui ? "daDangThongBao" : "daBoNhap", gui ? soEm : undefined);
}

export async function xacNhanThamGiaAction(f: FormData) {
  const ve = duongVe(f);
  const club = chu(f, "club");
  const ms = chu(f, "ms");
  if (!UUID.test(club) || (ms !== "" && !UUID.test(ms))) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("xac_nhan_tham_gia", { p_club: club, p_ms: ms ? [ms] : null }), "daXacNhanThamGia", soEm);
}

export async function huyXacNhanAction(f: FormData) {
  const ve = duongVe(f);
  const rec = chu(f, "record");
  if (!UUID.test(rec)) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("huy_xac_nhan_tham_gia", { p_id: rec }), "daHuyXacNhan");
}

export async function deXuatSuKienAction(f: FormData) {
  const ve = duongVe(f);
  const club = chu(f, "club_moi");
  const s = docSuKien(f);
  if (!UUID.test(club) || !s) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("de_xuat_su_kien", { p_club: club, ...s }), "daDeXuatSuKien");
}

export async function duyetSuKienAction(f: FormData) {
  const ve = duongVe(f);
  const id = chu(f, "id");
  const dongY = chu(f, "dong_y") === "1";
  if (!UUID.test(id)) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("duyet_su_kien", { p_id: id, p_dong_y: dongY, p_ly_do: chu(f, "ly_do").slice(0, SU_KIEN_MAX.lyDo) }),
    dongY ? "daDuyetSuKien" : "daTuChoiSuKien");
}

export async function huySuKienAction(f: FormData) {
  const ve = duongVe(f);
  const id = chu(f, "id");
  if (!UUID.test(id)) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("huy_su_kien", { p_id: id, p_ly_do: chu(f, "ly_do").slice(0, SU_KIEN_MAX.lyDo) }), "daHuySuKien");
}

export async function tongKetSuKienAction(f: FormData) {
  const ve = duongVe(f);
  const id = chu(f, "id");
  const coMat = f.getAll("co_mat").filter((x): x is string => typeof x === "string" && UUID.test(x));
  const tongKet = chu(f, "tong_ket");
  if (!UUID.test(id) || tongKet.length > SU_KIEN_MAX.tongKet) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  await goi(ve, (r) => r.rpc("tong_ket_su_kien", { p_id: id, p_co_mat: coMat, p_tong_ket: tongKet }), "daTongKet", soEm);
}

export async function dangKySuKienAction(f: FormData) {
  const ve = duongVe(f);
  const id = chu(f, "id");
  const dangKy = chu(f, "dang_ky") === "1";
  if (!UUID.test(id)) redirect(loi(ve, loiDauVao(DUONG, "du_lieu_sai").code));
  const p = await layPhien();
  if (dangKy && !("loi" in p) && (await quaNhip(p.rest, "club_event_signup"))) redirect(loi(ve, loiDauVao(DUONG, "thao_tac_qua_nhanh").code));
  await goi(ve, (r) => r.rpc("dang_ky_su_kien", { p_id: id, p_dang_ky: dangKy }), dangKy ? "daDangKySuKien" : "daHuyDangKy");
}
