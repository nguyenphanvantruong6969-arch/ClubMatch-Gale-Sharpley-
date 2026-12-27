import { layToken } from "@/lib/auth/phien";
import { UUID } from "@/lib/portal/dieu_huong";
import { cauHinhTuMoiTruong, Rest, type Loi } from "@/lib/db/rest";
import { docCauHoi, docThuThach, ganDapAn, laNguoiQuanLy } from "@/lib/thu_thach/du_lieu";
import { docDapAn, khachDichVu } from "@/lib/thu_thach/dich_vu";
import { xuatJson } from "@/lib/thu_thach/ngan_hang";
import { ghiDauVaoSai, ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { goiCoNhatKy } from "@/lib/bao_mat/goi_co_nhat_ky";

export const dynamic = "force-dynamic";

const loi = (status: number, code: string, params: Loi["params"] = {}) =>
  Response.json({ ok: false, data: null, errors: [{ code, params }] }, { status });

/**
 * Xuất ngân hàng câu hỏi (kèm đáp án) thành tệp JSON để sao lưu hoặc dùng lại kỳ sau. CHỈ người quản lý thử thách:
 *  1. đọc thử thách bằng token của CHÍNH người gọi (RLS) và hỏi `challenge_manage`: không phải người quản lý thì 403;
 *  2. chỉ sau đó mới đọc đáp án bằng cửa dịch vụ (`khachDichVu`, vai service_role trên Neon).
 */
export async function GET(_req: Request, ctx: { params: Promise<{ club: string }> }) {
  const { club } = await ctx.params;
  if (!UUID.test(club)) {
    ghiDauVaoSai("/api/thu-thach/[club]/ngan-hang", "tep_khong_hop_le");
    return loi(400, "tep_khong_hop_le");
  }
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return loi(503, "chua_cau_hinh");
  const token = await layToken();
  if (!token) return loi(401, "khong_dang_nhap");
  const rest = new Rest(cfg, token, goiCoNhatKy());
  const tc = await docThuThach(rest, club);
  if (!tc.ok) return loi(tc.errors[0].code === "khong_dang_nhap" ? 401 : 503, tc.errors[0].code, tc.errors[0].params);
  if (!tc.data) return loi(404, "khong_tim_thay");
  if (!(await laNguoiQuanLy(rest, tc.data.id))) {
    ghiSuKien("phan_quyen", "tu_choi", { duong: "/api/thu-thach/[club]/ngan-hang" });
    return loi(403, "khong_du_quyen");
  }
  const svc = await khachDichVu();
  if (!svc) return loi(503, "chua_cau_hinh");
  const cau = await docCauHoi(rest, tc.data.id);
  if (!cau.ok) return loi(503, cau.errors[0].code, cau.errors[0].params);
  const dap = await docDapAn(svc, (cau.data ?? []).map((c) => c.id!).filter(Boolean));
  if (!dap.ok) return loi(503, "loi_chung");
  return new Response(xuatJson(tc.data.kind, ganDapAn(cau.data ?? [], dap.data)), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ngan-hang-cau-hoi.json"',
      "Cache-Control": "no-store",
    },
  });
}
