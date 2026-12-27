import { layToken } from "@/lib/auth/phien";
import { cauHinhTuMoiTruong, Rest, type Loi } from "@/lib/db/rest";
import { MA_HTTP_TU_KIEM, taiGoi, tenTepTuKiem } from "@/lib/phan_bo/tu_kiem";
import { UUID } from "@/lib/portal/dieu_huong";
import { goiCoNhatKy } from "@/lib/bao_mat/goi_co_nhat_ky";

export const dynamic = "force-dynamic";

const loi = (status: number, code: string, params: Loi["params"] = {}) =>
  Response.json({ ok: false, data: null, errors: [{ code, params }] }, { status });

/** BM4: tải gói tự kiểm (JSON) của một học kỳ đã công bố, bằng token của CHÍNH người gọi (chỉ thành viên trường). */
export async function GET(_req: Request, ctx: { params: Promise<{ term: string }> }) {
  const { term } = await ctx.params;
  if (!UUID.test(term)) return loi(400, "du_lieu_sai");
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return loi(503, "chua_cau_hinh");
  const token = await layToken();
  if (!token) return loi(401, "khong_dang_nhap");
  const r = await taiGoi(new Rest(cfg, token, goiCoNhatKy()), term);
  if (!r.ok || !r.data) {
    const e = r.errors[0] ?? { code: "loi_chung", params: {} };
    return loi(MA_HTTP_TU_KIEM[e.code] ?? 503, e.code, e.params);
  }
  return new Response(JSON.stringify(r.data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${tenTepTuKiem(term)}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
