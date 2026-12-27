"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import type { Loi } from "@/lib/db/rest";
import { gocHamPython } from "@/lib/phan_bo/goc";
import { xepVong2 } from "@/lib/phan_bo/chay_vong2";
import { dongVong2, moVong2, tranTuForm, type PhamViVong2 } from "@/lib/phan_bo/vong2";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { loiDauVao, veTrangDau } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/a/[org]/hoc-ky/[term]/vong-2";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
const LOI_CHUNG: Loi = { code: "loi_chung", params: {} };

/** BS2 / T1-5: phạm vi lấy từ ô ẩn `pham_vi` (mặc định chua_co_cho); doi_clb quay về trang với `pv=doi_clb`. */
function dauVao(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  const phamVi: PhamViVong2 = chuoi(f, "pham_vi") === "doi_clb" ? "doi_clb" : "chua_co_cho";
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect(veTrangDau(DUONG));
  const goc = hrefCong(locale, `/a/${org}/hoc-ky/${term}/vong-2`);
  const kem = phamVi === "doi_clb" ? "&pv=doi_clb" : "";
  const ve = (x: Parameters<typeof urlVoiFlash>[1]) => urlVoiFlash(goc, x) + kem;
  return { term, goc, phamVi, ve };
}
async function phien(ve: (x: Parameters<typeof urlVoiFlash>[1]) => string) {
  const p = await layPhien();
  if ("loi" in p) redirect(ve({ loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  return p;
}

/** Hạn nhập theo giờ Việt Nam (ô datetime-local); trống = admin tự đóng (doi_clb: tự đóng ở ngày 18). */
function hanTuForm(v: string): string | null | "sai" {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return "sai";
  const d = new Date(`${v}:00+07:00`);
  return Number.isNaN(d.getTime()) ? "sai" : d.toISOString();
}

export async function moVong2Action(f: FormData) {
  const { term, phamVi, ve } = dauVao(f);
  const han = hanTuForm(chuoi(f, "het_han"));
  const tran = phamVi === "doi_clb" ? tranTuForm(chuoi(f, "tran_roi")) : null;
  if (han === "sai" || tran === "sai") redirect(ve({ loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await phien(ve);
  const r = await moVong2(p.rest, term, han, phamVi === "doi_clb" ? { choVang: chuoi(f, "cho_vang") === "1", tranRoi: tran } : undefined);
  redirect(r.ok ? ve({ ok: phamVi === "doi_clb" ? "daMoDoiClb" : "daMoVong2" }) : ve({ loi: r.errors[0] ?? LOI_CHUNG }));
}

export async function dongVong2Action(f: FormData) {
  const { term, phamVi, ve } = dauVao(f);
  const p = await phien(ve);
  const r = await dongVong2(p.rest, term, phamVi);
  redirect(r.ok ? ve({ ok: phamVi === "doi_clb" ? "daDongDoiClb" : "daDongVong2" }) : ve({ loi: r.errors[0] ?? LOI_CHUNG }));
}

/** Xếp thử (cùng hạt giống đã khoá, cùng điểm, chỉ chỗ còn lại / chỗ dư). Mỗi lần là một lần xếp mới, chưa công bố. */
export async function xepVong2Action(f: FormData) {
  const { term, phamVi, ve } = dauVao(f);
  const p = await phien(ve);
  const trang = gocHamPython();
  if (!trang) redirect(ve({ loi: { code: "chua_cau_hinh", params: {} } }));
  const r = await xepVong2(p, term, trang, phamVi);
  if (!r.ok || !r.data) redirect(ve({ loi: r.errors[0] ?? LOI_CHUNG }));
  redirect(ve({ ok: phamVi === "doi_clb" ? "daXepDoiClb" : "daXepVong2" }));
}

export async function congBoVong2Action(f: FormData) {
  const { phamVi, ve } = dauVao(f);
  const run = chuoi(f, "run");
  if (!UUID.test(run)) redirect(ve({ loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await phien(ve);
  const r = await p.rest.rpc<{ run_id: string }>("cong_bo_vong_2", { p_run: run });
  redirect(r.ok ? ve({ ok: phamVi === "doi_clb" ? "daCongBoDoiClb" : "daCongBoVong2" }) : ve({ loi: r.errors[0] ?? LOI_CHUNG }));
}
