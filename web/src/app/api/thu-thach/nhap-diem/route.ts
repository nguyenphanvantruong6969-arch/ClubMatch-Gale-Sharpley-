import { cungNguon } from "@/lib/bao_mat/nguon_goc";
import { layToken } from "@/lib/auth/phien";
import { xuLyNhapDiem } from "@/lib/thu_thach/api_diem";
import { cauHinhTuMoiTruong } from "@/lib/db/rest";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

export const dynamic = "force-dynamic";

/** Nhập điểm từ CSV: xem trước hoặc ghi một giao dịch, bằng token của giáo viên/admin (SQL kiểm quyền từng dòng). */
export async function POST(req: Request) {
  if (!cungNguon(req)) {
    ghiSuKien("nguon_goc", "tu_choi", { duong: "/api/thu-thach/nhap-diem" });
    return Response.json({ ok: false, data: null, errors: [{ code: "khong_du_quyen", params: {} }] }, { status: 403 });
  }
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return Response.json({ ok: false, data: null, errors: [{ code: "chua_cau_hinh", params: {} }] }, { status: 503 });
  const token = await layToken();
  if (!token) return Response.json({ ok: false, data: null, errors: [{ code: "khong_dang_nhap", params: {} }] }, { status: 401 });
  const r = await xuLyNhapDiem(await req.text(), cfg, token);
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}
