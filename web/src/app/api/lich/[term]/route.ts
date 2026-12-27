import { getTranslations } from "@/i18n/dich_may_chu";
import { layToken } from "@/lib/auth/phien";
import { cauHinhTuMoiTruong, Rest, type Loi } from "@/lib/db/rest";
import { docLichCuaToi, taoIcs, tenTepIcs } from "@/lib/lich/ics";
import { UUID } from "@/lib/portal/dieu_huong";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { goiCoNhatKy } from "@/lib/bao_mat/goi_co_nhat_ky";

export const dynamic = "force-dynamic";

const loi = (status: number, code: string, params: Loi["params"] = {}) =>
  Response.json({ ok: false, data: null, errors: [{ code, params }] }, { status });

const MA_HTTP: Record<string, number> = { khong_dang_nhap: 401, khong_du_quyen: 403, chua_cong_bo: 409, chua_co_lich: 409 };

/**
 * D2: tải lịch sinh hoạt CLB của chính người gọi (học sinh: CLB đang giữ chỗ; giáo viên: CLB phụ trách) dạng .ics.
 * Đọc bằng token của người gọi qua `lich_cua_toi`; phạm vi do SQL quyết định.
 */
export async function GET(req: Request, ctx: { params: Promise<{ term: string }> }) {
  const { term } = await ctx.params;
  const locale = new URL(req.url).searchParams.get("lang") === "en" ? "en" : "vi";
  if (!UUID.test(term)) return loi(400, "du_lieu_sai");
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return loi(503, "chua_cau_hinh");
  const token = await layToken();
  if (!token) return loi(401, "khong_dang_nhap");
  const r = await docLichCuaToi(new Rest(cfg, token, goiCoNhatKy()), term);
  if (!r.ok || !r.data) {
    const e = r.errors[0] ?? { code: "loi_chung", params: {} };
    if (MA_HTTP[e.code] === 403) ghiSuKien("phan_quyen", "tu_choi", { duong: "/api/lich/[term]" });
    return loi(MA_HTTP[e.code] ?? 503, e.code, e.params);
  }
  const t = await getTranslations({ locale, namespace: "lich" });
  const d = r.data;
  const ics = taoIcs(d, {
    tenLich: t("ics.tenLich", { hocKy: d.term.name, truong: d.org.name }),
    vai: { hoc_sinh: t("ics.hocSinh"), giao_vien: t("ics.giaoVien") },
    moTa: (m) => t("ics.moTa", { buoi: m.label, truong: d.org.name, hocKy: d.term.name }),
  });
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${tenTepIcs(d.term.name)}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
