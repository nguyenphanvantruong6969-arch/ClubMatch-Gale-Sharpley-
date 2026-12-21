"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { lyDoHopLe, LY_DO_MAX, LY_DO_MIN } from "@/lib/phan_bo/doi_cho_tay";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** NF1: admin đổi chỗ (hoặc bỏ chỗ) của một em ở một buổi, kèm lý do; SQL kiểm quyền, giai đoạn và sức chứa. */
export async function doiChoTayAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const hs = chuoi(f, "hs");
  const buoi = chuoi(f, "buoi");
  const clb = chuoi(f, "clb");
  const don = chuoi(f, "don");
  const lyDo = chuoi(f, "ly_do");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect("/");
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/doi-cho`) + (UUID.test(hs) ? `?hs=${hs}` : "");
  if (!UUID.test(hs) || !UUID.test(buoi) || (clb !== "bo" && !UUID.test(clb)) || (don !== "" && !UUID.test(don))) {
    redirect(urlVoiFlash(goc, { loi: { code: "du_lieu_sai", params: {} } }));
  }
  if (!lyDoHopLe(lyDo)) redirect(urlVoiFlash(goc, { loi: { code: "ly_do_ngan", params: { min: LY_DO_MIN, max: LY_DO_MAX } } }));
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc<{ club_cu: string | null; club_moi: string | null; vuot_suc_chua: boolean }>("doi_cho_tay", {
    p_term: term, p_ms: hs, p_day: buoi, p_club: clb === "bo" ? null : clb, p_ly_do: lyDo,
    p_appeal: don === "" ? null : don, p_vuot_suc_chua: chuoi(f, "vuot") === "1",
  });
  redirect(r.ok ? urlVoiFlash(goc, { ok: clb === "bo" ? "daBoChoTay" : "daDoiChoTay", params: {} })
    : urlVoiFlash(goc, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
