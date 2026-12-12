"use server";
import { redirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { boLienKet, chuanHoaMaPhuHuynh, lienKet } from "@/lib/phu_huynh/du_lieu";
import { UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";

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
  if (!ma) redirect(urlVoiFlash(trang, { loi: { code: "ma_ph_sai", params: {} } }));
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
  if (!UUID.test(hs)) redirect(urlVoiFlash(trang, { loi: { code: "du_lieu_sai", params: {} } }));
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await boLienKet(p.rest, p.uid, hs);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daGoLienKet" }) : urlVoiFlash(trang, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
