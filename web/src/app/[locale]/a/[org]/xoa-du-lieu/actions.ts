"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { chanPhienCu } from "@/lib/auth/vua_dang_nhap";
import type { Loi } from "@/lib/db/rest";
import { chuanHoaLyDo, huyYeuCauXoa, timHocSinh, yeuCauXoa } from "@/lib/luu_giu/yeu_cau_xoa";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/xoa-du-lieu";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
const e = (code: string): Loi => loiDauVao(DUONG, code);

function goc(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org)) redirect(veTrangDau(DUONG));
  return hrefCong(locale, `/a/${org}/xoa-du-lieu`);
}

/** LT2: admin trường yêu cầu xoá dữ liệu một học sinh (theo mã HS). Phải gõ lại mã HS để xác nhận. */
export async function yeuCauXoaAction(f: FormData) {
  const trang = goc(f);
  const orgId = chuoi(f, "orgId");
  const ma = chuoi(f, "ma_hs");
  if (!UUID.test(orgId)) redirect(urlVoiFlash(trang, { loi: e("khong_tim_thay") }));
  if (!ma || chuoi(f, "xac_nhan") !== ma) redirect(urlVoiFlash(trang, { loi: e("xac_nhan_sai") }));
  const ld = chuanHoaLyDo(chuoi(f, "ly_do"));
  if (!ld.ok) redirect(urlVoiFlash(trang, { loi: e("du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(trang, { loi: e(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh") }));
  const cu = await chanPhienCu(DUONG);
  if (cu) redirect(urlVoiFlash(trang, { loi: cu }));
  const hs = await timHocSinh(p.rest, orgId, ma);
  if (!hs.ok || !hs.data) redirect(urlVoiFlash(trang, { loi: hs.errors[0] ?? e("khong_tim_thay_hs") }));
  const r = await yeuCauXoa(p.rest, hs.data, ld.ly_do);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daYeuCauXoa" }) : urlVoiFlash(trang, { loi: r.errors[0] ?? e("loi_chung") }));
}

/** LT2: huỷ yêu cầu còn trong 30 ngày (khôi phục y như cũ). */
export async function huyYeuCauXoaAction(f: FormData) {
  const trang = goc(f);
  const id = chuoi(f, "id");
  if (!UUID.test(id)) redirect(urlVoiFlash(trang, { loi: e("khong_tim_thay") }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(trang, { loi: e(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh") }));
  const r = await huyYeuCauXoa(p.rest, id);
  if (!r.ok) redirect(urlVoiFlash(trang, { loi: r.errors[0] ?? e("loi_chung") }));
  redirect(urlVoiFlash(trang, { ok: r.data?.ma_hs_da_dung ? "daHuyXoaMaTrung" : "daHuyXoa" }));
}
