import { cungNguon } from "@/lib/bao_mat/nguon_goc";
import { layToken } from "@/lib/auth/phien";
import { xuLyLamBai } from "@/lib/lam_bai/api";
import { khoMedia } from "@/lib/media/kho";
import { cauHinhTuMoiTruong } from "@/lib/db/rest";
import { ghiDauVaoSai, ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

export const dynamic = "force-dynamic";

/**
 * Cầu nối làm bài của học sinh: mỗi hành động gọi MỘT hàm SQL bằng token của chính học sinh (RLS và kiểm tra trong SQL quyết định).
 * Không đọc, không trả đáp án: file này và `lib/lam_bai/*` không nhập gì từ `lib/thu_thach/*`.
 */
export async function POST(req: Request, ctx: { params: Promise<{ hanhDong: string }> }) {
  const { hanhDong } = await ctx.params;
  if (!cungNguon(req)) {
    ghiSuKien("nguon_goc", "tu_choi", { duong: "/api/lam-bai/[hanhDong]" });
    return Response.json({ ok: false, data: null, errors: [{ code: "khong_du_quyen", params: {} }] }, { status: 403 });
  }
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return Response.json({ ok: false, data: null, errors: [{ code: "chua_cau_hinh", params: {} }] }, { status: 503 });
  const token = await layToken();
  if (!token) return Response.json({ ok: false, data: null, errors: [{ code: "khong_dang_nhap", params: {} }] }, { status: 401 });
  const r = await xuLyLamBai(hanhDong, await req.text(), cfg, token, fetch, undefined, khoMedia());
  // ASVS 16.3.3: 4xx ở đây là dữ liệu bị ứng dụng loại, trước khi hỏi cơ sở dữ liệu.
  if ([400, 404, 413].includes(r.status)) ghiDauVaoSai("/api/lam-bai/[hanhDong]", r.body.errors[0]?.code ?? "du_lieu_sai");
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}
