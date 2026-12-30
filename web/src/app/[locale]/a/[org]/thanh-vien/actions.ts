"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { chanPhienCu } from "@/lib/auth/vua_dang_nhap";
import type { Kq, Loi, Rest } from "@/lib/db/rest";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { datLopChuNhiem, tachLop, TOI_DA_LOP } from "@/lib/chu_nhiem/du_lieu";
import type { DongNhap } from "@/lib/thanh_vien/csv";
import { TOI_DA_DONG } from "@/lib/thanh_vien/csv";
import {
  chuanHoaTenMien, hetHanSau, luuTenMien, nhapDanhSach, quyetDinh, taoMaMoi, VAI_MOI, xoaMaMoi, type KetQuaNhap, type VaiMoi,
} from "@/lib/thanh_vien/du_lieu";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/thanh-vien";

type F = FormData;
const VAI_CAN_BO = new Set<VaiMoi>(["club_staff", "homeroom"]);
const chuoi = (f: F, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
const e = (code: string): Loi => loiDauVao(DUONG, code);

/** Mọi thao tác trên trang Thành viên: kiểm đầu vào cơ bản, gọi Data API bằng token của người dùng, quay lại kèm thông báo. */
async function chay(f: F, lam: (rest: Rest, uid: string, orgId: string) => Promise<Kq<unknown> | Loi>, ok: string) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const orgId = chuoi(f, "orgId");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/thanh-vien`);
  if (!UUID.test(orgId)) redirect(urlVoiFlash(goc, { loi: e("khong_tim_thay") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: e(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh") }));
  const r = await lam(p.rest, p.uid, orgId);
  if ("code" in r) redirect(urlVoiFlash(goc, { loi: r }));
  redirect(r.ok ? urlVoiFlash(goc, { ok }) : urlVoiFlash(goc, { loi: r.errors[0] ?? e("loi_chung") }));
}

/** LG11: duyệt mọi người đã đánh dấu trong một lần gửi. Chia đợt vì mã đi trong địa chỉ (GL5). */
const MOI_DOT = 100;
export async function duyetAction(f: F) {
  await chay(f, async (rest, _u, orgId) => {
    const ids = [...new Set(f.getAll("id"))].filter((x): x is string => typeof x === "string" && UUID.test(x));
    if (ids.length === 0 || ids.length > TOI_DA_DONG) return e("khong_tim_thay");
    let r: Kq<unknown> | null = null;
    for (let i = 0; i < ids.length && r?.ok !== false; i += MOI_DOT) r = await quyetDinh(rest, orgId, ids.slice(i, i + MOI_DOT), true);
    return r!;
  }, "tvDaDuyet");
}

export async function tuChoiAction(f: F) {
  await chay(f, async (rest, _u, orgId) => {
    const id = chuoi(f, "id");
    return UUID.test(id) ? quyetDinh(rest, orgId, [id], false) : e("khong_tim_thay");
  }, "tvDaTuChoi");
}

export async function taoMaAction(f: F) {
  await chay(f, async (rest, uid, orgId) => {
    const vai = chuoi(f, "vai") as VaiMoi;
    const luot = Number(chuoi(f, "luot"));
    const ngay = Number(chuoi(f, "ngay") || "0");
    if (!VAI_MOI.includes(vai)) return e("du_lieu_sai");
    if (!Number.isInteger(luot) || luot < 1 || luot > 100000) return e("so_luot_sai");
    // Mã cho người của trường mở quyền xem dữ liệu học sinh; mã cho học sinh và phụ huynh thì không.
    const cu = VAI_CAN_BO.has(vai) ? await chanPhienCu(DUONG) : null;
    if (cu) return cu;
    return taoMaMoi(rest, orgId, uid, vai, luot, hetHanSau(ngay));
  }, "tvDaTaoMa");
}

export async function xoaMaAction(f: F) {
  await chay(f, async (rest, _u, orgId) => {
    const id = chuoi(f, "id");
    return UUID.test(id) ? xoaMaMoi(rest, orgId, id) : e("khong_tim_thay");
  }, "tvDaXoaMa");
}

export async function luuTenMienAction(f: F) {
  await chay(f, async (rest, _u, orgId) => {
    const cu = await chanPhienCu(DUONG);
    if (cu) return cu;
    return luuTenMien(rest, orgId, chuanHoaTenMien(chuoi(f, "ten_mien")));
  }, "tvDaLuuTenMien");
}

/** Nhập danh sách (gọi từ thành phần phía trình duyệt): trả kết quả, không chuyển trang, để giữ bảng xem trước. */
export async function nhapAction(orgId: string, rows: DongNhap[], xemTruoc: boolean): Promise<Kq<KetQuaNhap>> {
  if (!UUID.test(orgId) || !Array.isArray(rows) || rows.length === 0 || rows.length > TOI_DA_DONG) {
    return { ok: false, data: null, errors: [e("du_lieu_sai")] };
  }
  const sach: DongNhap[] = rows.map((r) => ({
    email: String(r?.email ?? "").slice(0, 300),
    full_name: String(r?.full_name ?? "").slice(0, 300),
    class_name: String(r?.class_name ?? "").slice(0, 100),
    student_code: String(r?.student_code ?? "").slice(0, 100),
  }));
  const p = await layPhien();
  if ("loi" in p) return { ok: false, data: null, errors: [e(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh")] };
  return nhapDanhSach(p.rest, orgId, sach, xemTruoc);
}

/** B1: gán (thay cả bộ) lớp cho một giáo viên chủ nhiệm. Hàm SQL kiểm quyền admin và vai homeroom của người được gán. */
export async function luuLopChuNhiemAction(f: F) {
  await chay(f, async (rest, _u, orgId) => {
    const id = chuoi(f, "userId");
    const lop = tachLop(chuoi(f, "lop"));
    if (!UUID.test(id)) return e("khong_tim_thay");
    if (lop.length > TOI_DA_LOP || lop.some((l) => l.length > 64)) return e("lop_chu_nhiem_sai");
    return datLopChuNhiem(rest, orgId, id, lop);
  }, "tvDaLuuLop");
}

/** AV1 (ASVS 7.4.5): đóng phiên đăng nhập của một người (email hoặc mã học sinh), hoặc cả trường khi đã đánh dấu đã biết hậu quả. */
export async function dongPhienAction(f: F) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const orgId = chuoi(f, "orgId");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/thanh-vien`);
  if (!UUID.test(orgId)) redirect(urlVoiFlash(goc, { loi: e("khong_tim_thay") }));
  const caTruong = chuoi(f, "ca_truong") === "1";
  const ai = chuoi(f, "ai").slice(0, 254);
  if (caTruong ? chuoi(f, "hieu") !== "1" : !ai) redirect(urlVoiFlash(goc, { loi: e("du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: e(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh") }));
  const cu = await chanPhienCu(DUONG);
  if (cu) redirect(urlVoiFlash(goc, { loi: cu }));
  const r = await p.rest.rpc<{ so: number }>("dong_phien_truong", { p_org: orgId, p_pham_vi: caTruong ? "ca_truong" : "mot_nguoi", p_ai: caTruong ? null : ai });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daDongPhien", params: { so: r.data?.so ?? 0 } }) : urlVoiFlash(goc, { loi: r.errors[0] ?? e("loi_chung") }));
}
