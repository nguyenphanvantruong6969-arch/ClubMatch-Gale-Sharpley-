import { layToken } from "@/lib/auth/phien";
import { tieuDeBuocHai } from "@/lib/passkey/tieu_de";
import { docHocKy, docNguonXuat, ghepDauVaoXuat } from "@/lib/hoc_ky/du_lieu";
import { dungBanMau } from "@/lib/hoc_ky/xuat_so_nhap";
import { UUID } from "@/lib/portal/dieu_huong";
import { cauHinhTuMoiTruong, Rest, type Loi } from "@/lib/db/rest";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { HAN_CHO_MS } from "@/lib/bao_mat/han_cho";
import { goiCoNhatKy } from "@/lib/bao_mat/goi_co_nhat_ky";

export const dynamic = "force-dynamic";

const loi = (status: number, code: string, params: Loi["params"] = {}) =>
  Response.json({ ok: false, data: null, errors: [{ code, params }] }, { status });

/**
 * Tải SO_NHAP_CLB.xlsx của một học kỳ. Chỉ admin của trường đó:
 *  1. đọc dữ liệu bằng token của CHÍNH người gọi (RLS: người không phải admin đọc ra rỗng, và học kỳ của trường khác không thấy);
 *  2. dựng JSON `dinhDang` 1 bằng TypeScript (`dungBanMau`);
 *  3. gửi sang hàm Python `/api/so_nhap/xuat` kèm token: hàm đó hỏi lại Neon `term_admin` rồi mới đổi định dạng bằng mã của kiosk.
 * Không có xlsx nào được viết trong TypeScript.
 */
export async function GET(req: Request, ctx: { params: Promise<{ term: string }> }) {
  const { term } = await ctx.params;
  if (!UUID.test(term)) return loi(400, "tep_khong_hop_le");
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return loi(503, "chua_cau_hinh");
  const token = await layToken();
  if (!token) return loi(401, "khong_dang_nhap");
  const rest = new Rest(cfg, token, goiCoNhatKy());
  const h = await docHocKy(rest, term);
  if (!h.ok) return loi(h.errors[0].code === "khong_dang_nhap" ? 401 : 503, h.errors[0].code, h.errors[0].params);
  if (!h.data) return loi(404, "khong_tim_thay");
  const nguon = await docNguonXuat(rest, h.data);
  if (!nguon.ok || !nguon.data) return loi(403, nguon.errors[0]?.code ?? "khong_du_quyen");
  const duLieu = dungBanMau(ghepDauVaoXuat(nguon.data));
  let res: Response;
  try {
    res = await fetch(new URL("/api/so_nhap/xuat", req.url), {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(await tieuDeBuocHai()) },
      body: JSON.stringify({ term_id: term, du_lieu: duLieu }), cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(HAN_CHO_MS.xuatSoNhap),
    });
  } catch {
    return loi(503, "khong_ket_noi");
  }
  const kq = (await res.json().catch(() => null)) as { ok?: boolean; data?: { so_nhap_b64?: string } | null; errors?: Loi[] } | null;
  if (!res.ok || !kq?.ok || !kq.data?.so_nhap_b64) {
    const e = kq?.errors?.[0] ?? { code: "loi_chung", params: {} };
    // Hàm Python hỏi lại `term_admin`: đây là nơi người không phải quản trị bị từ chối.
    if (e.code === "khong_du_quyen") ghiSuKien("phan_quyen", "tu_choi", { duong: "/api/hoc-ky/[term]/so-nhap" });
    return loi(res.status >= 400 ? res.status : 502, e.code, e.params);
  }
  return new Response(Buffer.from(kq.data.so_nhap_b64, "base64"), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="SO_NHAP_CLB.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
