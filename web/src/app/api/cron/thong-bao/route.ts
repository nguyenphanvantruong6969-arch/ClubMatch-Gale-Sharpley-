import webpush from "web-push";
import { HAN_PHIEN } from "@/lib/auth/han_phien";
import { sqlDichVu } from "@/lib/db/admin";
import { cauHinhPush, guiHangLoat as guiPush, type PushCanGui } from "@/lib/thong_bao/push";
import { baoLoiMayChu } from "@/lib/phan_tich/loi_may_chu";
import { donNeuBat } from "@/lib/luu_giu/don";
import { xoaTepCho } from "@/lib/luu_giu/xoa_tep";
import { xoaBlobMedia } from "@/lib/media/kho";
import { cauHinhThu, dungBiMat, guiHangLoat, tranNgay, type ThuCanGui } from "@/lib/thong_bao/email";
import { ghiLoi, ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const tra = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * B2 + C6 + NF3: chạy theo lịch (cron của Vercel mỗi ngày + GitHub Actions mỗi giờ). Tạo nhắc hạn cho mọi học sinh chưa nộp, rồi gửi thư
 * nhắc trong hạn mức ngày (`email_quota`). Chỉ người có `CRON_SECRET` gọi được. Thiếu khoá Brevo thì vẫn tạo nhắc trong
 * ứng dụng và báo tên biến còn thiếu.
 */
type Sql = ReturnType<typeof sqlDichVu>;

const DUONG = "/api/cron/thong-bao";
/** GL7: lỗi của việc chạy theo lịch không ai đang nhìn, nên gửi sang PostHog (chỉ tên lỗi và ngăn xếp, không thông điệp). */
async function baoHong(loi: unknown): Promise<void> {
  ghiLoi(DUONG, loi instanceof Error ? loi.name : "Error");
  await baoLoiMayChu(loi, { path: DUONG, method: "GET" }, { routePath: DUONG, routeType: "route" });
}
const hongVi = (ten: string) => Object.assign(new Error(""), { name: ten });

/**
 * AV1: xoá phiên đăng nhập quá hạn (`HAN_PHIEN`). Khối lỗi riêng: hỏng (vd. migration chưa chạy) không chặn việc khác.
 */
async function donPhien(sql: Sql): Promise<{ so: number } | { loi: unknown }> {
  try {
    const [{ av1_don_phien: so }] = await sql<{ av1_don_phien: number }>("select public.av1_don_phien($1, $2)", [HAN_PHIEN.toiDaNgay, HAN_PHIEN.khongDungNgay]);
    return { so };
  } catch (loi) {
    return { loi };
  }
}

/** AV1: thư về tài khoản. Khối lỗi riêng như dọn phiên. */
async function thuBaoMat(sql: Sql, toiDa: number): Promise<ThuCanGui[]> {
  try {
    const [{ av1_bao_lien_ket: ds }] = await sql<{ av1_bao_lien_ket: ThuCanGui[] }>("select public.av1_bao_lien_ket($1)", [toiDa]);
    return ds ?? [];
  } catch (loi) {
    await baoHong(loi);
    return [];
  }
}

/**
 * ASVS 6.3.7: thư báo cấp lại mã (AV1) và thư báo passkey thay đổi (PK1). Mỗi loại một khối lỗi riêng; cơ sở dữ liệu chưa
 * chạy migration (không có hàm, mã 42883) thì bỏ qua.
 */
const THU_THEO_HAM = [
  "select public.av1_thu_cap_lai_ma($1) as ds",
  "select public.pk1_thu_passkey($1) as ds",
] as const;
async function thuTheoHam(sql: Sql, cau: (typeof THU_THEO_HAM)[number], toiDa: number): Promise<ThuCanGui[]> {
  try {
    const [{ ds }] = await sql<{ ds: ThuCanGui[] }>(cau, [toiDa]);
    return ds ?? [];
  } catch (loi) {
    if ((loi as { code?: unknown }).code !== "42883") await baoHong(loi);
    return [];
  }
}

/**
 * NF3: đẩy các thông báo mới (24 giờ) tới máy đã bật, SAU phần thư và trong khối lỗi riêng: lỗi đẩy không làm hỏng thư.
 * Mỗi tin chờ tối đa 5 giây. Thiếu khoá VAPID thì bỏ qua và báo tên biến còn thiếu.
 */
async function dayThongBao(sql: Sql): Promise<{ da_day: number; may_hong: number } | { thieu: string[] } | { loi: true }> {
  const pcfg = cauHinhPush(process.env);
  if (!pcfg.ok) return { thieu: pcfg.thieu };
  try {
    webpush.setVapidDetails(pcfg.cfg.lienHe, pcfg.cfg.congKhai, pcfg.cfg.rieng);
    const [{ lay_push_can_gui: ds }] = await sql<{ lay_push_can_gui: PushCanGui[] }>("select public.lay_push_can_gui($1)", [1000]);
    const kq = await guiPush((dich, duLieu) => webpush.sendNotification(dich, duLieu, { TTL: 24 * 3600, urgency: "normal", timeout: 5000 }), ds ?? []);
    if (kq.hong.length) await sql("select public.xoa_push_hong($1::text[])", [kq.hong]);
    return { da_day: kq.daGui, may_hong: kq.hong.length };
  } catch (e) {
    await baoHong(e);
    return { loi: true };
  }
}

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET) return tra(503, { ok: false, data: null, errors: [{ code: "chua_cau_hinh", params: { thieu: "CRON_SECRET" } }] });
  if (!dungBiMat(req.headers.get("authorization"), process.env.CRON_SECRET)) {
    ghiSuKien("bi_mat_cron", "tu_choi", { duong: DUONG });
    return tra(401, { ok: false, data: null, errors: [{ code: "khong_dang_nhap", params: {} }] });
  }
  let sql;
  try {
    sql = sqlDichVu();
  } catch {
    return tra(503, { ok: false, data: null, errors: [{ code: "chua_cau_hinh", params: {} }] });
  }
  // SUA-F1 B14: lỗi SQL / thư không bao giờ lộ nguyên văn ra ngoài.
  try {
    // Dọn phiên đứng đầu (có khối lỗi riêng): bước sau hỏng thì phiên quá hạn vẫn được dọn.
    const don_phien = await donPhien(sql);
    const [{ quet_nhac_han: daTao }] = await sql<{ quet_nhac_han: number }>("select public.quet_nhac_han()", []);
    // C6: lời mời danh sách chờ quá 48 giờ -> hết hạn, rồi mời em kế tiếp (cũng chạy mỗi khi có người trả lời / trả chỗ).
    const [{ quet_loi_moi: q }] = await sql<{ quet_loi_moi: { data?: { clb_het_han?: number } } }>("select public.quet_loi_moi()", []);
    const hetHan = q?.data?.clb_het_han ?? 0;
    // Báo lỗi dọn phiên sau hai bước chính: khi cả cơ sở dữ liệu hỏng thì chỉ một báo lỗi.
    if ("loi" in don_phien) await baoHong(don_phien.loi);
    const phien = "so" in don_phien ? { phien_het_han: don_phien.so } : { loi_phien: true };
    // LT1: dọn dữ liệu tạm hết hạn, chỉ khi DON_DU_LIEU=1 (mặc định không xoá gì). Hỏng ở đây không chặn việc gửi nhắc.
    const don = await donNeuBat(sql as never, process.env);
    // LT2: tệp Blob của học sinh đã bị xoá hẳn (cũng chỉ khi DON_DU_LIEU=1).
    const tep = await xoaTepCho(sql as never, xoaBlobMedia(), process.env);
    const cfg = cauHinhThu(process.env);
    // AV1 (6.3.7): không có cấu hình thư thì chỉ tạo thông báo "có cách đăng nhập mới" trong ứng dụng (hạn mức 0).
    if (!cfg.ok) await thuBaoMat(sql, 0);
    if (!cfg.ok) return tra(200, { ok: true, errors: [], data: { da_tao: daTao, loi_moi_het_han: hetHan, da_gui: 0, thieu: cfg.thieu, day: await dayThongBao(sql), ...don, ...tep, ...phien } });
    const [{ lay_thu_can_gui: thu }] = await sql<{ lay_thu_can_gui: ThuCanGui[] }>("select public.lay_thu_can_gui($1)", [tranNgay(process.env)]);
    // Giữ chỗ thư tài khoản SAU khi đã lấy xong thư nhắc: bước trước hỏng thì không thư nào bị đánh dấu rồi bỏ.
    const baoMat = await thuBaoMat(sql, tranNgay(process.env));
    // Lần lượt, vì mỗi hàm giữ chỗ trong cùng hạn mức ngày.
    for (const cau of THU_THEO_HAM) baoMat.push(...await thuTheoHam(sql, cau, tranNgay(process.env)));
    const { daGui, hong } = await guiHangLoat(fetch, cfg.cfg, [...baoMat, ...(thu ?? [])]);
    if (hong.length) {
      await sql("select public.tra_lai_thu($1::uuid[])", [hong]);
      await baoHong(hongVi("ThuGuiHong"));
    }
    return tra(200, { ok: true, errors: [], data: { da_tao: daTao, loi_moi_het_han: hetHan, da_gui: daGui, hong: hong.length, day: await dayThongBao(sql), ...don, ...tep, ...phien } });
  } catch (e) {
    await baoHong(e);
    return tra(500, { ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] });
  }
}
