"use server";
import { redirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { chanPhienCu } from "@/lib/auth/vua_dang_nhap";
import { huyYeuCauXoa, yeuCauXoa } from "@/lib/luu_giu/yeu_cau_xoa";
import { boLienKet, chuanHoaMaPhuHuynh, lienKet } from "@/lib/phu_huynh/du_lieu";
import { UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/parent";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

function boi(f: FormData) {
  const raw = chuoi(f, "locale");
  const locale: Locale = (LOCALES as readonly string[]).includes(raw) ? (raw as Locale) : LOCALES[0];
  return { trang: getPathname({ href: "/parent", locale }), signIn: getPathname({ href: "/sign-in", locale }) };
}

/** D5: phụ huynh nhập mã con đưa và đồng ý. Hàm SQL kiểm mã còn hạn, chưa dùng, con còn học; ghi đồng ý, báo cho con. */
export async function lienKetAction(f: FormData) {
  const { trang, signIn } = boi(f);
  const ma = chuanHoaMaPhuHuynh(chuoi(f, "ma"));
  if (!ma) redirect(urlVoiFlash(trang, { loi: loiDauVao(DUONG, "ma_ph_sai") }));
  const dongY = f.get("dong_y") === "1";
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await lienKet(p.rest, ma, dongY);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daLienKetCon" }) : urlVoiFlash(`${trang}`, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** D5: phụ huynh thôi theo dõi một con. */
export async function boLienKetAction(f: FormData) {
  const { trang, signIn } = boi(f);
  const hs = chuoi(f, "hoc_sinh");
  if (!UUID.test(hs)) redirect(urlVoiFlash(trang, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await boLienKet(p.rest, p.uid, hs);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daGoLienKet" }) : urlVoiFlash(trang, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** LT2: phụ huynh đã xác minh yêu cầu xoá dữ liệu của con (ẩn ngay, xoá hẳn sau 30 ngày). */
export async function xoaConAction(f: FormData) {
  const { trang, signIn } = boi(f);
  const ms = chuoi(f, "membership");
  if (!UUID.test(ms) || f.get("hieu") !== "1") redirect(urlVoiFlash(trang, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const cu = await chanPhienCu(DUONG);
  if (cu) redirect(urlVoiFlash(trang, { loi: cu }));
  const r = await yeuCauXoa(p.rest, ms, null);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daYeuCauXoa" }) : urlVoiFlash(trang, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** LT2: phụ huynh huỷ yêu cầu xoá của mình (trong 30 ngày). */
export async function huyXoaConAction(f: FormData) {
  const { trang, signIn } = boi(f);
  const id = chuoi(f, "id");
  if (!UUID.test(id)) redirect(urlVoiFlash(trang, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await huyYeuCauXoa(p.rest, id);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daHuyXoa" }) : urlVoiFlash(trang, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
