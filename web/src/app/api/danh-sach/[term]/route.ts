import { getTranslations } from "@/i18n/dich_may_chu";
import { layToken } from "@/lib/auth/phien";
import { cauHinhTuMoiTruong, Rest, type Loi } from "@/lib/db/rest";
import { docDanhSach, KIEU_DANH_SACH, tenTep, trangXlsx, type KieuDanhSach } from "@/lib/phan_bo/danh_sach";
import { UUID } from "@/lib/portal/dieu_huong";
import { taoXlsx } from "@/lib/xuat/xlsx";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { goiCoNhatKy } from "@/lib/bao_mat/goi_co_nhat_ky";

export const dynamic = "force-dynamic";

const loi = (status: number, code: string, params: Loi["params"] = {}) =>
  Response.json({ ok: false, data: null, errors: [{ code, params }] }, { status });

const MA_HTTP: Record<string, number> = { khong_dang_nhap: 401, khong_du_quyen: 403, khong_tim_thay: 404, chua_cong_bo: 409, chua_chon_lan_xep: 409 };

/**
 * C5: tải danh sách CLB (`?kieu=clb`) hoặc danh sách lớp (`?kieu=lop`) của lần xếp đã chọn, dạng Excel. Dữ liệu đọc bằng
 * token của CHÍNH người gọi qua `danh_sach_xep` (phạm vi admin / giáo viên CLB / chủ nhiệm do SQL quyết định).
 */
export async function GET(req: Request, ctx: { params: Promise<{ term: string }> }) {
  const { term } = await ctx.params;
  const q = new URL(req.url).searchParams;
  const kieu = q.get("kieu") ?? "clb";
  const locale = q.get("lang") === "en" ? "en" : "vi";
  if (!UUID.test(term) || !(KIEU_DANH_SACH as readonly string[]).includes(kieu)) return loi(400, "du_lieu_sai");
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return loi(503, "chua_cau_hinh");
  const token = await layToken();
  if (!token) return loi(401, "khong_dang_nhap");
  const r = await docDanhSach(new Rest(cfg, token, goiCoNhatKy()), term);
  if (!r.ok || !r.data) {
    const e = r.errors[0] ?? { code: "loi_chung", params: {} };
    if (MA_HTTP[e.code] === 403) ghiSuKien("phan_quyen", "tu_choi", { duong: "/api/danh-sach/[term]" });
    return loi(MA_HTTP[e.code] ?? 503, e.code, e.params);
  }
  const t = await getTranslations({ locale, namespace: "danhSach" });
  const tep = taoXlsx(trangXlsx(r.data, kieu as KieuDanhSach, {
    stt: t("cot.stt"), ten: t("cot.ten"), ma: t("cot.ma"), lop: t("cot.lop"), buoi: t("cot.buoi"), clb: t("cot.clb"),
    chuaCo: t("chuaCoCho"), khongTen: t("khongTen"), khongLop: t("khongLop"),
  }));
  return new Response(Buffer.from(tep), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${tenTep(r.data.term.name, kieu as KieuDanhSach)}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
