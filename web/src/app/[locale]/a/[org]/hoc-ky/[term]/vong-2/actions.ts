"use server";
import { redirect } from "next/navigation";
import { layPhien } from "@/lib/auth/phien";
import type { Loi } from "@/lib/db/rest";
import { gocHamPython } from "@/lib/phan_bo/goc";
import { xepVong2 } from "@/lib/phan_bo/chay_vong2";
import { dongVong2, moVong2 } from "@/lib/phan_bo/vong2";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
const LOI_CHUNG: Loi = { code: "loi_chung", params: {} };

function dauVao(f: FormData) {
  const locale = chuoi(f, "locale");
  const org = chuoi(f, "org");
  const term = chuoi(f, "term");
  if (!/^[a-z]{2}$/.test(locale) || !SLUG.test(org) || !UUID.test(term)) redirect("/");
  return { term, goc: hrefCong(locale, `/a/${org}/hoc-ky/${term}/vong-2`) };
}
async function phien(goc: string) {
  const p = await layPhien();
  if ("loi" in p) redirect(urlVoiFlash(goc, { loi: { code: p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh", params: {} } }));
  return p;
}

/** Hạn nhập theo giờ Việt Nam (ô datetime-local); trống = admin tự đóng. */
function hanTuForm(v: string): string | null | "sai" {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return "sai";
  const d = new Date(`${v}:00+07:00`);
  return Number.isNaN(d.getTime()) ? "sai" : d.toISOString();
}

export async function moVong2Action(f: FormData) {
  const { term, goc } = dauVao(f);
  const han = hanTuForm(chuoi(f, "het_han"));
  if (han === "sai") redirect(urlVoiFlash(goc, { loi: { code: "du_lieu_sai", params: {} } }));
  const p = await phien(goc);
  const r = await moVong2(p.rest, term, han);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daMoVong2" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? LOI_CHUNG }));
}

export async function dongVong2Action(f: FormData) {
  const { term, goc } = dauVao(f);
  const p = await phien(goc);
  const r = await dongVong2(p.rest, term);
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daDongVong2" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? LOI_CHUNG }));
}

/** Xếp thử vòng 2 (cùng hạt giống đã khoá, cùng điểm, chỉ chỗ còn lại). Mỗi lần là một lần xếp mới, chưa công bố. */
export async function xepVong2Action(f: FormData) {
  const { term, goc } = dauVao(f);
  const p = await phien(goc);
  const trang = gocHamPython();
  if (!trang) redirect(urlVoiFlash(goc, { loi: { code: "chua_cau_hinh", params: {} } }));
  const r = await xepVong2(p, term, trang);
  if (!r.ok || !r.data) redirect(urlVoiFlash(goc, { loi: r.errors[0] ?? LOI_CHUNG }));
  redirect(urlVoiFlash(goc, { ok: "daXepVong2" }));
}

export async function congBoVong2Action(f: FormData) {
  const { goc } = dauVao(f);
  const run = chuoi(f, "run");
  if (!UUID.test(run)) redirect(urlVoiFlash(goc, { loi: { code: "du_lieu_sai", params: {} } }));
  const p = await phien(goc);
  const r = await p.rest.rpc<{ run_id: string }>("cong_bo_vong_2", { p_run: run });
  redirect(r.ok ? urlVoiFlash(goc, { ok: "daCongBoVong2" }) : urlVoiFlash(goc, { loi: r.errors[0] ?? LOI_CHUNG }));
}
