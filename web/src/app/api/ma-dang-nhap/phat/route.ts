import { readFile } from "node:fs/promises";
import path from "node:path";
import { getTranslations } from "next-intl/server";
import { SITE_URL } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { sqlDichVu } from "@/lib/db/admin";
import { phatMa, xepPhieu, type CheDo } from "@/lib/ma_ca_nhan/phat";
import { taoPhieuPdf } from "@/lib/ma_ca_nhan/phieu_pdf";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PHONG = path.join(process.cwd(), "src", "lib", "ma_ca_nhan", "phong");

/** Cùng gốc với trang: chặn form từ trang khác gửi tới (CSRF), vì đây là route handler chứ không phải server action. */
function cungGoc(req: Request): boolean {
  const o = req.headers.get("origin");
  if (!o) return false;
  const ta = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL).origin;
  return o === ta || o === new URL(req.url).origin;
}

/**
 * MD3: admin trường bấm "Phát mã" / "Cấp lại" ở trang Thành viên -> PDF phiếu tải về ngay. Mã gốc chỉ sống trong yêu cầu
 * này; không lưu Blob, không ghi nhật ký có mã. Lỗi thì quay lại trang Thành viên kèm thông báo.
 */
export async function POST(req: Request) {
  const f = await req.formData().catch(() => null);
  const s = (k: string) => (typeof f?.get(k) === "string" ? (f.get(k) as string).trim() : "");
  const locale = s("locale") === "en" ? "en" : "vi";
  const org = s("org");
  const orgId = s("orgId");
  const cheDo = s("che_do") as CheDo;
  const goc = SLUG.test(org) ? hrefCong(locale, `/a/${org}/thanh-vien`) : hrefCong(locale, "/");
  const ve = (code: string) => Response.redirect(new URL(urlVoiFlash(goc, { loi: { code, params: {} } }), req.url), 303);
  if (!cungGoc(req)) return new Response(null, { status: 403 });
  if (!f || !SLUG.test(org) || !UUID.test(orgId)) return ve("du_lieu_sai");
  const p = await layPhien();
  if ("loi" in p) return ve(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh");
  let sql;
  try {
    sql = sqlDichVu();
  } catch {
    return ve("chua_cau_hinh");
  }
  const kq = await phatMa(sql, { orgId, uid: p.uid, cheDo, lop: s("lop").slice(0, 64) || null, maHs: s("ma_hs").slice(0, 64) || null })
    .catch(() => ({ ok: false as const, data: null, errors: [{ code: "loi_chung", params: {} }] }));
  if (!kq.ok || !kq.data) return ve(kq.errors[0]?.code ?? "loi_chung");

  const t = await getTranslations({ locale, namespace: "maDangNhap.pdf" });
  const o = await p.rest.select<{ name: string }>("organization", `id=eq.${orgId}&select=name&limit=1`);
  const [phongThuong, phongDam] = await Promise.all([
    readFile(path.join(PHONG, "BeVietnamPro-Regular.ttf")),
    readFile(path.join(PHONG, "BeVietnamPro-Bold.ttf")),
  ]);
  const goc_ = (process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL).replace(/\/+$/, "");
  const pdf = await taoPhieuPdf(xepPhieu(kq.data.phieu, locale), {
    tenTruong: (o.ok && o.data?.[0]?.name) || org,
    urlVao: `${goc_}${hrefCong(locale, "/vao")}`,
    nhan: {
      tieuDe: t("tieuDe"), lop: t("lop"), maHs: t("maHs"), giaoVien: t("giaoVien"), khongLop: t("khongLop"),
      huongDan: t.raw("huongDan") as string, giuKin: t("giuKin"), trang: t.raw("trang") as string,
    },
    phongThuong: new Uint8Array(phongThuong),
    phongDam: new Uint8Array(phongDam),
  });
  const ngay = new Date().toISOString().slice(0, 10);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${t("tenTep")}-${org}-${cheDo}-${ngay}.pdf"`,
      "Cache-Control": "no-store, private",
      "X-Robots-Tag": "noindex",
    },
  });
}
