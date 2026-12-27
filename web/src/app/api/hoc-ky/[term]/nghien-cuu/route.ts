import { layToken } from "@/lib/auth/phien";
import { cauHinhTuMoiTruong, Rest, type Loi } from "@/lib/db/rest";
import { docBanXuat, tenTepNghienCuu } from "@/lib/luu_giu/nghien_cuu";
import { UUID } from "@/lib/portal/dieu_huong";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { goiCoNhatKy } from "@/lib/bao_mat/goi_co_nhat_ky";

export const dynamic = "force-dynamic";

const loi = (status: number, code: string, params: Loi["params"] = {}) =>
  Response.json({ ok: false, data: null, errors: [{ code, params }] }, { status });
const MA_HTTP: Record<string, number> = { khong_dang_nhap: 401, khong_du_quyen: 403, khong_tim_thay: 404 };

/** LT3: tải bản xuất nghiên cứu (JSON) của một học kỳ, bằng token của CHÍNH người gọi (chỉ admin trường / PA). */
export async function GET(_req: Request, ctx: { params: Promise<{ term: string }> }) {
  const { term } = await ctx.params;
  if (!UUID.test(term)) return loi(400, "du_lieu_sai");
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return loi(503, "chua_cau_hinh");
  const token = await layToken();
  if (!token) return loi(401, "khong_dang_nhap");
  const r = await docBanXuat(new Rest(cfg, token, goiCoNhatKy()), term);
  if (!r.ok || !r.data) {
    const e = r.errors[0] ?? { code: "loi_chung", params: {} };
    if (MA_HTTP[e.code] === 403) ghiSuKien("phan_quyen", "tu_choi", { duong: "/api/hoc-ky/[term]/nghien-cuu" });
    return loi(MA_HTTP[e.code] ?? 503, e.code, e.params);
  }
  return new Response(JSON.stringify(r.data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${tenTepNghienCuu(term)}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
