import { layToken } from "@/lib/auth/phien";
import { docDemand } from "@/lib/dang_ky/du_lieu";
import { UUID } from "@/lib/portal/dieu_huong";
import { cauHinhTuMoiTruong, Rest, type Loi } from "@/lib/db/rest";
import { goiCoNhatKy } from "@/lib/bao_mat/goi_co_nhat_ky";

export const dynamic = "force-dynamic";

const loi = (status: number, code: string, params: Loi["params"] = {}) =>
  Response.json({ ok: false, data: null, errors: [{ code, params }] }, { status });

/**
 * Bộ đếm chỗ cho học sinh: chỉ SỐ ĐẾM (`club_demand`), không có dòng học sinh. Màn hình gọi mỗi 30 giây (không Realtime).
 * `private, max-age=10`: trình duyệt dùng lại trong 10 giây, nên gọi dồn không đè lên cơ sở dữ liệu.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ term: string }> }) {
  const { term } = await ctx.params;
  if (!UUID.test(term)) return loi(400, "tep_khong_hop_le");
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return loi(503, "chua_cau_hinh");
  const token = await layToken();
  if (!token) return loi(401, "khong_dang_nhap");
  const r = await docDemand(new Rest(cfg, token, goiCoNhatKy()), term);
  if (!r.ok) return loi(r.errors[0].code === "khong_dang_nhap" ? 401 : 503, r.errors[0].code, r.errors[0].params);
  return Response.json({ ok: true, data: r.data, errors: [] }, { headers: { "Cache-Control": "private, max-age=10, stale-while-revalidate=20" } });
}
