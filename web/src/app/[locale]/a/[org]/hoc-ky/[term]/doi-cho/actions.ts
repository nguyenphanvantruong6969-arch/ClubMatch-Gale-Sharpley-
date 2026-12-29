"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import { lyDoHopLe, LY_DO_MAX, LY_DO_MIN } from "@/lib/phan_bo/doi_cho_tay";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/hoc-ky/[term]/doi-cho";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

/** NF1: admin đổi chỗ (hoặc bỏ chỗ) của một em ở một buổi, kèm lý do; SQL kiểm quyền, giai đoạn và sức chứa. */
export async function doiChoTayAction(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const hs = chuoi(f, "hs");
  // LB4: một ô chọn cho mọi buổi, giá trị là "buổi:câu lạc bộ" (hoặc "buổi:bo").
  const [buoi, clb = ""] = chuoi(f, "clb").split(":");
  const don = chuoi(f, "don");
  const lyDo = chuoi(f, "ly_do");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect(veTrangDau(DUONG));
  const duong = hrefCong(locale, `/a/${org}/hoc-ky/${term}/doi-cho`);
  const em = UUID.test(hs) ? `&hs=${hs}` : "";
  const ve = (f2: Parameters<typeof urlVoiFlash>[1]) => urlVoiFlash(duong, f2) + em;
  if (!UUID.test(hs) || !UUID.test(buoi) || (clb !== "bo" && !UUID.test(clb)) || (don !== "" && !UUID.test(don))) {
    redirect(ve({ loi: loiDauVao(DUONG, "du_lieu_sai") }));
  }
  if (!lyDoHopLe(lyDo)) redirect(ve({ loi: loiDauVao(DUONG, "ly_do_ngan", { min: LY_DO_MIN, max: LY_DO_MAX }) }));
  const p = await layPhien();
  if ("loi" in p) redirect(ve({ loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  const r = await p.rest.rpc<{ club_cu: string | null; club_moi: string | null; vuot_suc_chua: boolean }>("doi_cho_tay", {
    p_term: term, p_ms: hs, p_day: buoi, p_club: clb === "bo" ? null : clb, p_ly_do: lyDo,
    p_appeal: don === "" ? null : don, p_vuot_suc_chua: chuoi(f, "vuot") === "1",
  });
  redirect(r.ok ? ve({ ok: clb === "bo" ? "daBoChoTay" : "daDoiChoTay", params: {} })
    : ve({ loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
