"use server";
import { redirect } from "next/navigation";
import { tangCho } from "@/lib/hoc_ky/nhu_cau";
import { docGioiThieu } from "@/lib/xem_truoc/du_lieu";
import { laChuDe } from "@/lib/xem_truoc/chu_de";
import { layPhien } from "@/lib/auth/phien";
import { phanLoai, type LoaiThuThach, type PhieuThietLap } from "@/lib/hoc_ky/loai_clb";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/t/[org]";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
const soTuForm = (f: FormData, k: string): number | null => {
  const v = chuoi(f, k);
  return v === "" ? null : Number(v);
};

/**
 * Lưu phiếu thiết lập (5 câu hỏi). Loại CLB do `phanLoai` tính lại Ở MÁY CHỦ (không tin giá trị hiển thị ở trình duyệt);
 * quyền sửa và khoá loại do RLS + trigger SQL quyết (loại khoá từ OPEN; SELECTIVE phải được admin duyệt, giáo viên không tự duyệt được).
 */
export async function luuPhieu(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const clubId = chuoi(f, "clubId");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/t/${org}`);
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  if (!UUID.test(clubId)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "khong_tim_thay") }));

  const moNhom = chuoi(f, "moNhom") === "co";
  const phieu: PhieuThietLap = {
    lichSinhHoat: chuoi(f, "lich").slice(0, 200), moNhom, sucChuaToiDa: moNhom ? null : soTuForm(f, "cho"), lyDoGioiHan: chuoi(f, "lyDo").slice(0, 200),
    sucChuaPhong: moNhom ? soTuForm(f, "phong") : null, soThanhVienToiThieu: Number(chuoi(f, "thanhVien")),
    canKyNang: !moNhom && chuoi(f, "kyNang") === "co",
    loaiThuThach: ["TRAC_NGHIEM", "VIDEO", "ANH"].includes(chuoi(f, "thuThach")) ? (chuoi(f, "thuThach") as LoaiThuThach) : undefined,
    diemSan: soTuForm(f, "diemSan") ?? undefined,
  };
  const kq = phanLoai(phieu);
  if (!kq.ok || !kq.loai) redirect(urlVoiFlash(goc, { loi: kq.loi[0] ?? { code: "du_lieu_sai", params: {} } }));

  const r = await p.rest.patch("club", `id=eq.${clubId}`, {
    type: kq.loai,
    capacity: kq.chiTieu,
    ...(kq.loai === "FREE" ? { room_capacity: phieu.sucChuaPhong, max_groups: null } : {}),
    min_members: phieu.soThanhVienToiThieu,
    setup_answers: {
      lich_sinh_hoat: phieu.lichSinhHoat, mo_nhom: phieu.moNhom, ly_do_gioi_han: phieu.lyDoGioiHan, can_ky_nang: phieu.canKyNang,
      loai_thu_thach: phieu.loaiThuThach ?? null, diem_san: kq.diemSan, so_thanh_vien_toi_thieu: phieu.soThanhVienToiThieu,
    },
  });
  redirect(urlVoiFlash(goc, r.ok ? { ok: "ketQuaLuu", params: { loai: kq.loai } } : { loi: r.errors[0] }));
}

/** CT2: người phụ trách tăng chỗ CLB của mình ở giai đoạn Xem nhu cầu (RLS chỉ cho CLB được gán). */
export async function tangChoAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/t/${org}`);
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await tangCho(p.rest, chuoi(f, "id"), chuoi(f, "cho"));
  redirect(urlVoiFlash(goc, r.ok && r.data ? { ok: "daTangCho", params: r.data } : { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** XT1: mô tả và ba dòng giới thiệu học sinh đọc khi xem trước, kèm chủ đề khi form có ô đó (BT1). Hai hàm SQL tự kiểm quyền và chế độ chỉ đọc. */
export async function luuGioiThieu(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const clubId = chuoi(f, "clubId");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/t/${org}`);
  const o = docGioiThieu(f);
  const chuDe = f.has("chu_de") ? chuoi(f, "chu_de") : null;
  if (!o || !UUID.test(clubId) || (chuDe && !laChuDe(chuDe))) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  let r = await p.rest.rpc("luu_gioi_thieu_clb", {
    p_club: clubId, p_mo_ta: o.mo_ta, p_buoi_thuong_lam: o.buoi_thuong_lam, p_can_chuan_bi: o.can_chuan_bi, p_nguoi_phu_trach: o.nguoi_phu_trach,
  });
  if (r.ok && chuDe !== null) r = await p.rest.rpc("dat_chu_de_clb", { p_club: [clubId], p_chu_de: [chuDe] });
  redirect(urlVoiFlash(goc, r.ok ? { ok: "daLuuGioiThieu" } : { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
