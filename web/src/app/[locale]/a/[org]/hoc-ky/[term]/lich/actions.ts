"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import type { Kq, Loi, Rest } from "@/lib/db/rest";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/hoc-ky/[term]/lich";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** D2: admin lưu khoảng ngày sinh hoạt và thứ, giờ của từng buổi. Kiểm lại hết ở SQL (`dat_lich`). */
export async function datLichAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/lich`);
  const ids = f.getAll("day").filter((x): x is string => typeof x === "string" && UUID.test(x)).slice(0, 14);
  const gio = ids.map((id) => ({ day_id: id, thu: chuoi(f, `thu_${id}`), bat_dau: chuoi(f, `bd_${id}`), ket_thuc: chuoi(f, `kt_${id}`) }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc("dat_lich", { p_term: term, p_tu: chuoi(f, "tu") || null, p_den: chuoi(f, "den") || null, p_gio: gio });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daLuuLich" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}

/** NC1: thêm, gỡ, gửi tin cho một đợt nghỉ chung. Quyền, giới hạn ngày và người nhận đều do SQL quyết. */
async function ngayNghi(f: FormData, goi: (r: Rest, term: string) => Promise<Kq<{ id?: string; da_gui?: boolean; so_nhan?: number }>>, ok: string) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/lich`);
  // `muc=nghi`: lời đáp (được hay lỗi) hiện ngay trong mục ngày nghỉ, nơi người bấm đang đứng, không phải ở đầu trang.
  const veMuc = (url: string) => `${url}${url.includes("?") ? "&" : "?"}muc=nghi#ngay-nghi`;
  const hong = (loi: Loi) => veMuc(urlVoiFlash(goc, { loi }));
  const p = await layPhien();
  if ("loi" in p) redirect(hong({ code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} }));
  const r = await goi(p.rest, term);
  if (!r.ok || !r.data) redirect(hong(r.errors[0] ?? { code: "loi_chung", params: {} }));
  if (r.data.da_gui === false) redirect(veMuc(goc));               // đã gửi từ trước: hàng đã ghi rõ
  const moi = r.data.id && UUID.test(r.data.id) ? `&moi=${r.data.id}` : "";
  redirect(veMuc(`${urlVoiFlash(goc, { ok, params: { n: r.data.so_nhan ?? 0 } })}${moi}`));
}
const dot = (f: FormData) => (UUID.test(chuoi(f, "id")) ? chuoi(f, "id") : null);

export async function themNgayNghiAction(f: FormData) {
  await ngayNghi(f, (r, term) => r.rpc("them_ngay_nghi", { p_term: term, p_ten: chuoi(f, "ten"), p_tu: chuoi(f, "tu") || null, p_den: chuoi(f, "den") || null }), "daThemNgayNghi");
}
export async function goNgayNghiAction(f: FormData) {
  await ngayNghi(f, (r) => r.rpc("xoa_ngay_nghi", { p_id: dot(f) }), "daGoNgayNghi");
}
export async function baoNgayNghiAction(f: FormData) {
  await ngayNghi(f, (r) => r.rpc("bao_ngay_nghi", { p_id: dot(f) }), "daBaoNgayNghi");
}
