"use server";
import { redirect } from "next/navigation";
import { getPathname } from "@/i18n/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import type { Loi } from "@/lib/db/rest";
import { UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { goiYSlug, guiDon, kiemDon, rutDon } from "@/lib/truong/dang_ky";
import { loiDauVao } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/register-school";

const chuoi = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");

function boi(f: FormData) {
  const raw = chuoi(f, "locale").trim();
  const locale: Locale = (LOCALES as readonly string[]).includes(raw) ? (raw as Locale) : LOCALES[0];
  return { trang: getPathname({ href: "/register-school", locale }), signIn: getPathname({ href: "/sign-in", locale }) };
}

const O_DON = ["ten", "slug", "tinh", "chuc_vu", "so_hs", "ghi_chu"] as const;
/** SP2: lỗi thì trả lại đúng những gì đã gõ, để biểu mẫu không trống. */
export type KetQuaDon = { loi: Loi; gia: Record<(typeof O_DON)[number], string> } | null;

/** D7: gửi đơn đăng ký trường. Hàm SQL kiểm mỗi người một đơn đang chờ, đường dẫn chưa dùng, báo quản trị nền tảng. */
export async function guiDonAction(_truoc: KetQuaDon, f: FormData): Promise<KetQuaDon> {
  const { trang, signIn } = boi(f);
  const gia = Object.fromEntries(O_DON.map((k) => [k, chuoi(f, k)])) as NonNullable<KetQuaDon>["gia"];
  const d = {
    ten: gia.ten, slug: gia.slug.trim() || goiYSlug(gia.ten), tinh: gia.tinh, chucVu: gia.chuc_vu,
    soHs: Number(gia.so_hs), ghiChu: gia.ghi_chu,
  };
  const ma = kiemDon(d);
  if (ma) return { loi: loiDauVao(DUONG, ma), gia };
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await guiDon(p.rest, d);
  if (r.ok) redirect(urlVoiFlash(trang, { ok: "daGuiDonTruong" }));
  return { loi: r.errors[0] ?? { code: "loi_chung", params: {} }, gia };
}

/** D7: người nộp rút đơn đang chờ. */
export async function rutDonAction(f: FormData) {
  const { trang, signIn } = boi(f);
  const id = chuoi(f, "id").trim();
  if (!UUID.test(id)) redirect(urlVoiFlash(trang, { loi: loiDauVao(DUONG, "du_lieu_sai") }));
  const p = await layPhien();
  if ("loi" in p) redirect(signIn);
  const r = await rutDon(p.rest, id);
  redirect(r.ok ? urlVoiFlash(trang, { ok: "daRutDonTruong" }) : urlVoiFlash(trang, { loi: r.errors[0] ?? { code: "loi_chung", params: {} } }));
}
