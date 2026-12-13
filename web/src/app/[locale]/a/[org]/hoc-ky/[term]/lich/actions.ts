"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** D2: admin lưu khoảng ngày sinh hoạt và thứ, giờ của từng buổi. Kiểm lại hết ở SQL (`dat_lich`). */
export async function datLichAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect("/");
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/lich`);
  const ids = f.getAll("day").filter((x): x is string => typeof x === "string" && UUID.test(x)).slice(0, 14);
  const gio = ids.map((id) => ({ day_id: id, thu: chuoi(f, `thu_${id}`), bat_dau: chuoi(f, `bd_${id}`), ket_thuc: chuoi(f, `kt_${id}`) }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("dat_lich", { p_term: term, p_tu: chuoi(f, "tu") || null, p_den: chuoi(f, "den") || null, p_gio: gio });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daLuuLich" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
