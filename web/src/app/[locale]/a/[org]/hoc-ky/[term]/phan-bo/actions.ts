"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import type { Loi } from "@/lib/db/rest";
import { xepThu } from "@/lib/phan_bo/chay";
import { phanTramChu } from "@/lib/phan_bo/cong_bang";
import { gocHamPython } from "@/lib/phan_bo/goc";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/hoc-ky/[term]/phan-bo";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

function dauVao(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect(veTrangDau(DUONG));
  return { locale, term, goc: hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`) };
}

/** Xếp thử: động cơ kiosk chạy trên dữ liệu hiện tại; kết quả lưu làm một lần xếp (chưa công bố). */
export async function xepThuAction(f: FormData) {
  const { locale, term, goc } = dauVao(f);
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const trang = gocHamPython();
  if (!trang) redirect(urlVoiFlash(goc, { loi: { code: "chua_cau_hinh", params: {} } }));
  const r = await xepThu(p, term, trang);
  if (!r.ok || !r.data) redirect(urlVoiFlash(goc, { loi: r.errors[0] ?? ({ code: "loi_chung", params: {} } as Loi) }));
  redirect(urlVoiFlash(goc, { ok: "daXepThu", params: { pt: phanTramChu(locale, r.data.stats.ty_le_nv1), chua: r.data.stats.chua_xep } }));
}

/** Chọn lần xếp mới nhất làm kết quả chính thức (hàm SQL kiểm quyền admin và giai đoạn). */
export async function chonLanXepAction(f: FormData) {
  const { goc } = dauVao(f);
  const run = chuoi(f, "run");
  if (!UUID.test(run)) redirect(urlVoiFlash(goc, { loi: loiDauVao(DUONG, "tep_khong_hop_le") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc<{ run_id: string }>("chon_lan_xep", { p_run: run });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daChonLanXep" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
