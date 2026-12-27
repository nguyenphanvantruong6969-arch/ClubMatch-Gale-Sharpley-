import { getTranslations } from "@/i18n/dich_may_chu";
import { layToken } from "@/lib/auth/phien";
import { goiCoNhatKy } from "@/lib/bao_mat/goi_co_nhat_ky";
import { cauHinhTuMoiTruong, Rest, type Loi } from "@/lib/db/rest";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { docSoSanh, trangXlsxSoSanh } from "@/lib/phan_bo/so_sanh_ky";
import { SLUG } from "@/lib/portal/dieu_huong";
import { taoXlsx } from "@/lib/xuat/xlsx";

export const dynamic = "force-dynamic";

const loi = (status: number, code: string, params: Loi["params"] = {}) =>
  Response.json({ ok: false, data: null, errors: [{ code, params }] }, { status });

const MA_HTTP: Record<string, number> = { khong_dang_nhap: 401, khong_du_quyen: 403, khong_tim_thay: 404 };

/**
 * BS4: tải bảng so sánh các học kỳ dạng Excel. Chỉ đọc; dữ liệu đọc bằng token của CHÍNH người gọi qua `so_sanh_hoc_ky`
 * (quyền admin trường do SQL quyết định). `?thu=1` thêm học kỳ chưa công bố, ghi rõ «mô phỏng».
 */
export async function GET(req: Request, ctx: { params: Promise<{ org: string }> }) {
  const { org } = await ctx.params;
  const q = new URL(req.url).searchParams;
  const locale = q.get("lang") === "en" ? "en" : "vi";
  if (!SLUG.test(org)) return loi(400, "du_lieu_sai");
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return loi(503, "chua_cau_hinh");
  const token = await layToken();
  if (!token) return loi(401, "khong_dang_nhap");
  const rest = new Rest(cfg, token, goiCoNhatKy());
  const o = await docOrg(rest, org);
  if (!o.ok || !o.data) return loi(404, "khong_tim_thay");
  const r = await docSoSanh(rest, o.data.id, q.get("thu") === "1");
  if (!r.ok || !r.data) {
    const e = r.errors[0] ?? { code: "loi_chung", params: {} };
    return loi(MA_HTTP[e.code] ?? 503, e.code, e.params);
  }
  const t = await getTranslations({ locale, namespace: "bs4" });
  const b = (k: string) => t(`bang.${k}` as never);
  const tep = taoXlsx(trangXlsxSoSanh(r.data.ky, {
    tieuDe: [b("ky"), b("em"), b("luot"), `${b("nv1")} (%)`, `${b("top2")} (%)`, `${b("chuaCo")} (%)`, `${b("bocTham")} (%)`, b("hailong"), b("traLoi"), b("khieuNai")],
    moPhong: t("moPhong"), khongCo: t("clb.khongCo"), trangTong: t("trangTong"), trangClb: t("trangClb"), cotClb: t("clb.ten"),
  }));
  return new Response(Buffer.from(tep), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${t("tenTep")}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
