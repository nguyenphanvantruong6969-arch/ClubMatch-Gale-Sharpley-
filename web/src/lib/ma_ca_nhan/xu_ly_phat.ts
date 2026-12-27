import { loiDauVao } from "@/lib/bao_mat/loi_dau_vao";
import "server-only";
import type { Loi } from "@/lib/db/rest";
import type { SqlDichVu } from "@/lib/db/admin";
import { hrefCong, SLUG, UUID, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { chuanBiPhat, ghiPhat, xepPhieu, type CheDo } from "./phat";
import { taoPhieuPdf, type NhanPhieu } from "./phieu_pdf";

/** Những gì route cần từ bên ngoài (test truyền bản giả). */
export interface PhuThuoc {
  siteUrl: string;
  phien: () => Promise<{ uid: string } | { loi: "chuaCauHinh" | "canDangNhap" }>;
  sql: () => SqlDichVu;
  /** Người gọi có được phát mã cho trường này không, hỏi qua Data API bằng token của họ. `null` là được, còn lại là mã lỗi. */
  quyen: (orgId: string) => Promise<string | null>;
  /** Phiên đăng nhập có quá cũ cho việc phát mã không (AV2, ASVS 7.5.3). `null` là được. */
  phienCu: () => Promise<Loi | null>;
  nhan: (locale: "vi" | "en") => Promise<NhanPhieu & { tenTep: string }>;
  tenTruong: (orgId: string) => Promise<string | null>;
  phong: () => Promise<{ thuong: Uint8Array; dam: Uint8Array }>;
  env?: Record<string, string | undefined>;
}

/** Cùng gốc với trang: chặn form từ trang khác (CSRF), vì đây là route handler chứ không phải server action. */
export function cungGoc(origin: string | null, siteUrl: string, reqUrl: string): boolean {
  if (!origin) return false;
  try {
    return origin === new URL(siteUrl).origin || origin === new URL(reqUrl).origin;
  } catch {
    return false;
  }
}

/**
 * MD3: xử lý POST "Phát mã" / "Cấp lại". Thứ tự an toàn: chuẩn bị (đọc + sinh trong bộ nhớ) -> dựng PDF -> GHI -> trả PDF.
 * Bất kỳ bước nào trước khi ghi lỗi thì không mã nào bị đổi. Không log, không lưu tệp, không cache.
 */
export async function xuLyPhat(req: Request, d: PhuThuoc): Promise<Response> {
  if (!cungGoc(req.headers.get("origin"), d.siteUrl, req.url)) return new Response(null, { status: 403 });
  const f = await req.formData().catch(() => null);
  const s = (k: string) => (typeof f?.get(k) === "string" ? (f.get(k) as string).trim() : "");
  const locale = s("locale") === "en" ? "en" : "vi";
  const org = s("org");
  const orgId = s("orgId");
  const cheDo = s("che_do") as CheDo;
  const goc = SLUG.test(org) ? hrefCong(locale, `/a/${org}/thanh-vien`) : hrefCong(locale, "/");
  const ve = (l: Loi | undefined) =>
    Response.redirect(new URL(urlVoiFlash(goc, { loi: l ?? { code: "loi_chung", params: {} } }), req.url), 303);
  const e = (code: string): Loi => ({ code, params: {} });
  if (!f || !SLUG.test(org) || !UUID.test(orgId)) return ve(loiDauVao("/api/ma-dang-nhap/phat", "du_lieu_sai"));
  const p = await d.phien();
  if ("loi" in p) return ve(e(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh"));
  // PK1: lời gọi dưới dùng vai máy chủ, nên hỏi quyền bằng token của chính người gọi trước (kiểm cả bước hai).
  const quyen = await d.quyen(orgId);
  if (quyen) return ve(e(quyen));
  const cu = await d.phienCu();
  if (cu) return ve(cu);
  let sql: SqlDichVu;
  try {
    sql = d.sql();
  } catch {
    return ve(e("chua_cau_hinh")); // máy chủ chưa có chuỗi nối CSDL
  }
  try {
    const a = { orgId, uid: p.uid, cheDo };
    const [nhan, phong, tenTruong] = await Promise.all([d.nhan(locale), d.phong(), d.tenTruong(orgId)]);
    const lo = await chuanBiPhat(sql, { ...a, lop: s("lop").slice(0, 64) || null, maHs: s("ma_hs").slice(0, 64) || null }, d.env);
    if (!lo.ok || !lo.data) return ve(lo.errors[0]);
    const pdf = await taoPhieuPdf(xepPhieu(lo.data.phieu, locale), {
      tenTruong: tenTruong || org,
      urlVao: `${d.siteUrl.replace(/\/+$/, "")}${hrefCong(locale, "/vao")}`,
      nhan, phongThuong: phong.thuong, phongDam: phong.dam,
    });
    const gh = await ghiPhat(sql, a, lo.data);
    if (!gh.ok) return ve(gh.errors[0]);
    const ngay = new Date().toISOString().slice(0, 10);
    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nhan.tenTep}-${org}-${cheDo}-${ngay}.pdf"`,
        "Cache-Control": "no-store, private",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    // Không ghi chi tiết (có thể chứa dữ liệu lô): chỉ mã lỗi chung.
    return ve(e("loi_chung"));
  }
}
