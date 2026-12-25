/**
 * NF3: thông báo đẩy (Web Push, chuẩn W3C: Push API + service worker). Chỉ gửi từ route cron trên máy chủ; khoá riêng VAPID
 * không bao giờ ra trình duyệt (scripts/check-bundle-secrets.mjs canh). Hàm ở đây thuần (nhận hàm gửi làm tham số) để test
 * không cần mạng. Nội dung đẩy chỉ là câu chung của loại thông báo (như trong chuông), không có tên học sinh hay lý do.
 */
import vi from "../../../messages/vi.json";

export type PushCanGui = {
  notification_id: string;
  kind: string;
  term_name: string | null;
  lan: number | null;
  org_slug: string | null;
  endpoint: string;
  p256dh: string;
  auth: string;
};
export type CauHinhPush = { congKhai: string; rieng: string; lienHe: string };
export type NoiDungPush = { title: string; body: string; url: string; tag: string };
/** Gửi một tin; trả mã HTTP của dịch vụ đẩy (201 là được), hoặc ném lỗi có `statusCode`. */
export type GuiMot = (dich: { endpoint: string; keys: { p256dh: string; auth: string } }, duLieu: string) => Promise<{ statusCode: number }>;

const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** Đủ khoá VAPID chưa; thiếu thì trả tên biến (không bao giờ trả giá trị). Khoá công khai cũng dùng ở trình duyệt. */
export function cauHinhPush(env: Record<string, string | undefined>): { ok: true; cfg: CauHinhPush } | { ok: false; thieu: string[] } {
  const congKhai = (env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim();
  const rieng = (env.VAPID_PRIVATE_KEY ?? "").trim();
  const thieu: string[] = [];
  if (!BASE64URL.test(congKhai)) thieu.push("NEXT_PUBLIC_VAPID_PUBLIC_KEY");
  if (!BASE64URL.test(rieng)) thieu.push("VAPID_PRIVATE_KEY");
  if (thieu.length) return { ok: false, thieu };
  const lienHe = (env.VAPID_SUBJECT ?? "").trim() || `${(env.NEXT_PUBLIC_SITE_URL ?? "https://clubmatch-mauve.vercel.app").replace(/\/+$/, "")}/contact`;
  return { ok: true, cfg: { congKhai, rieng, lienHe } };
}

const LOAI = vi.thongBao.loai as Record<string, string>;

/** Câu của thông báo như trong chuông (tiếng Việt, ngôn ngữ mặc định), mở trang thông báo khi bấm. */
export function noiDung(m: Pick<PushCanGui, "kind" | "term_name" | "notification_id"> & { lan?: number | null }): NoiDungPush {
  const mau = Object.prototype.hasOwnProperty.call(LOAI, m.kind) ? LOAI[m.kind] : LOAI.khac;
  const hocKy = (m.term_name ?? "").slice(0, 120) || vi.thongBao.hocKyNay;
  return {
    title: "ClubMatch",
    body: mau.replace(/\{hocKy\}/g, hocKy).replace(/\{lan\}/g, String(m.lan && m.lan > 0 ? Math.trunc(m.lan) : 1)).slice(0, 240),
    url: "/thong-bao",
    tag: m.notification_id,
  };
}

/** Gửi lần lượt theo nhóm nhỏ. Máy trả 404 / 410 là đăng ký đã hết, 403 là đăng ký theo khoá VAPID cũ: trả về để xoá.
 *  Lỗi khác bỏ qua (không gửi lại). */
export async function guiHangLoat(gui: GuiMot, ds: PushCanGui[], nhom = 20): Promise<{ daGui: number; hong: string[] }> {
  let daGui = 0;
  const hong = new Set<string>();
  for (let i = 0; i < ds.length; i += nhom) {
    const kq = await Promise.allSettled(ds.slice(i, i + nhom).map((x) =>
      gui({ endpoint: x.endpoint, keys: { p256dh: x.p256dh, auth: x.auth } }, JSON.stringify(noiDung(x)))));
    kq.forEach((r, j) => {
      const code = r.status === "fulfilled" ? r.value.statusCode : Number((r.reason as { statusCode?: number })?.statusCode);
      if (code >= 200 && code < 300) daGui += 1;
      else if (code === 403 || code === 404 || code === 410) hong.add(ds[i + j].endpoint);
    });
  }
  return { daGui, hong: [...hong] };
}

