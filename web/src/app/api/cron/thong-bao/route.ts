import webpush from "web-push";
import { sqlDichVu } from "@/lib/db/admin";
import { cauHinhPush, guiHangLoat as guiPush, type PushCanGui } from "@/lib/thong_bao/push";
import { cauHinhThu, dungBiMat, guiHangLoat, tranNgay, type ThuCanGui } from "@/lib/thong_bao/email";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const tra = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * B2 + C6 + NF3: chạy theo lịch (cron của Vercel mỗi ngày + GitHub Actions mỗi giờ). Tạo nhắc hạn cho mọi học sinh chưa nộp, rồi gửi thư
 * nhắc trong hạn mức ngày (`email_quota`). Chỉ người có `CRON_SECRET` gọi được. Thiếu khoá Brevo thì vẫn tạo nhắc trong
 * ứng dụng và báo tên biến còn thiếu.
 */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET) return tra(503, { ok: false, data: null, errors: [{ code: "chua_cau_hinh", params: { thieu: "CRON_SECRET" } }] });
  if (!dungBiMat(req.headers.get("authorization"), process.env.CRON_SECRET)) {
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
    const [{ quet_nhac_han: daTao }] = await sql<{ quet_nhac_han: number }>("select public.quet_nhac_han()", []);
    // C6: lời mời danh sách chờ quá 48 giờ -> hết hạn, rồi mời em kế tiếp (cũng chạy mỗi khi có người trả lời / trả chỗ).
    const [{ quet_loi_moi: q }] = await sql<{ quet_loi_moi: { data?: { clb_het_han?: number } } }>("select public.quet_loi_moi()", []);
    const hetHan = q?.data?.clb_het_han ?? 0;
    // NF3: đẩy các thông báo mới (24 giờ) tới máy đã bật; thiếu khoá VAPID thì bỏ qua và báo tên biến còn thiếu.
    const pcfg = cauHinhPush(process.env);
    let day: { da_day: number; may_hong: number } | { thieu: string[] } = { thieu: pcfg.ok ? [] : pcfg.thieu };
    if (pcfg.ok) {
      webpush.setVapidDetails(pcfg.cfg.lienHe, pcfg.cfg.congKhai, pcfg.cfg.rieng);
      const [{ lay_push_can_gui: ds }] = await sql<{ lay_push_can_gui: PushCanGui[] }>("select public.lay_push_can_gui($1)", [300]);
      const kq = await guiPush((dich, duLieu) => webpush.sendNotification(dich, duLieu, { TTL: 24 * 3600, urgency: "normal" }), ds ?? []);
      if (kq.hong.length) await sql("select public.xoa_push_hong($1::text[])", [kq.hong]);
      day = { da_day: kq.daGui, may_hong: kq.hong.length };
    }
    const cfg = cauHinhThu(process.env);
    if (!cfg.ok) return tra(200, { ok: true, errors: [], data: { da_tao: daTao, loi_moi_het_han: hetHan, da_gui: 0, thieu: cfg.thieu, day } });
    const [{ lay_thu_can_gui: thu }] = await sql<{ lay_thu_can_gui: ThuCanGui[] }>("select public.lay_thu_can_gui($1)", [tranNgay(process.env)]);
    const { daGui, hong } = await guiHangLoat(fetch, cfg.cfg, thu ?? []);
    if (hong.length) await sql("select public.tra_lai_thu($1::uuid[])", [hong]);
    return tra(200, { ok: true, errors: [], data: { da_tao: daTao, loi_moi_het_han: hetHan, da_gui: daGui, hong: hong.length, day } });
  } catch {
    return tra(500, { ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] });
  }
}
