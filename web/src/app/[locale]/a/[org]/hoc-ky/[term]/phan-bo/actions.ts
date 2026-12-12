"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import type { Loi } from "@/lib/db/rest";
import { xepThu } from "@/lib/phan_bo/chay";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

function dauVao(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect("/");
  return { term, goc: hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`) };
}

/** Gốc https://host của chính trang (gọi hàm Python cùng triển khai). Host lạ -> null. */
async function gocTrang(): Promise<string | null> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  if (!/^[a-z0-9.-]{1,253}(:\d{1,5})?$/i.test(host)) return null;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return `${local ? "http" : "https"}://${host}`;
}

/** Xếp thử: động cơ kiosk chạy trên dữ liệu hiện tại; kết quả lưu làm một lần xếp (chưa công bố). */
export async function xepThuAction(f: FormData) {
  const { term, goc } = dauVao(f);
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const trang = await gocTrang();
  if (!trang) redirect(urlVoiFlash(goc, { loi: { code: "tep_khong_hop_le", params: {} } }));
  const r = await xepThu(p, term, trang);
  if (!r.ok || !r.data) redirect(urlVoiFlash(goc, { loi: r.errors[0] ?? ({ code: "loi_chung", params: {} } as Loi) }));
  redirect(urlVoiFlash(goc, { ok: "daXepThu", params: { pt: r.data.stats.ty_le_nv1, chua: r.data.stats.chua_xep } }));
}

/** Chọn lần xếp mới nhất làm kết quả chính thức (hàm SQL kiểm quyền admin và giai đoạn). */
export async function chonLanXepAction(f: FormData) {
  const { goc } = dauVao(f);
  const run = chuoi(f, "run");
  if (!UUID.test(run)) redirect(urlVoiFlash(goc, { loi: { code: "tep_khong_hop_le", params: {} } }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc<{ run_id: string }>("chon_lan_xep", { p_run: run });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daChonLanXep" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
