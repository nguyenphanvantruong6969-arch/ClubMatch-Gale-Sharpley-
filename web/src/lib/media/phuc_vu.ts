/**
 * Phục vụ lại tệp MEDIA riêng tư (bài quay/chụp) cho người được xem: chủ bài, người chấm được phân công, admin của trường.
 * Quyền do hàm SQL media_read_ok quyết, gọi bằng token của CHÍNH người xem. Không có quyền hoặc không có tệp đều trả 404
 * (không lộ tệp nào tồn tại). Tệp đi qua máy chủ, không có URL công khai nào.
 */
import { Rest, type CauHinhRest } from "../db/rest";
import { DUONG_DAN_KHO } from "../lam_bai/trang_thai";
import { goiCoNhatKy } from "../bao_mat/goi_co_nhat_ky";

const MIME_CHO_PHEP = ["video/mp4", "video/webm", "video/quicktime", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export interface KhoDoc {
  docTep(path: string, khoang?: string | null): Promise<{ stream: ReadableStream<Uint8Array>; size: number; mime: string; contentRange: string | null } | null>;
}

/** Chỉ nhận MỘT khoảng byte đơn giản ("bytes=0-", "bytes=100-199", "bytes=-500"); còn lại bỏ qua và trả cả tệp. */
const KHOANG = /^bytes=(\d{1,12}-\d{0,12}|-\d{1,12})$/;

/** Đường dẫn trong trang (người chấm bấm xem). null nếu đường dẫn sai dạng. */
export function urlMedia(duongDan: string): string | null {
  return DUONG_DAN_KHO.test(duongDan) ? `/api/media/${duongDan}` : null;
}

const CSP = "default-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; sandbox";
const khong = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": CSP } });

export async function phucVuMedia(
  manh: string[], cfg: CauHinhRest | null, token: string | null, kho: KhoDoc | null, goi: typeof fetch = fetch, range: string | null = null,
): Promise<Response> {
  const path = manh.join("/");
  if (manh.length !== 3 || !DUONG_DAN_KHO.test(path)) return khong(404);
  if (!cfg || !kho) return khong(503);
  if (!token) return khong(401);
  const q = await new Rest(cfg, token, goiCoNhatKy(goi)).rpc<boolean>("media_read_ok", { p_name: path });
  if (!q.ok && q.errors[0]?.code === "khong_ket_noi") return khong(503);
  if (!q.ok || q.data !== true) return khong(404);
  let tep: Awaited<ReturnType<KhoDoc["docTep"]>>;
  try {
    tep = await kho.docTep(path, range && KHOANG.test(range) ? range : null);
  } catch {
    return khong(503);
  }
  if (!tep) return khong(404);
  const phan = tep.contentRange && /^bytes \d+-\d+\/\d+$/.test(tep.contentRange) ? tep.contentRange : null;
  return new Response(tep.stream, {
    status: phan ? 206 : 200,
    headers: {
      ...(phan ? { "Content-Range": phan } : {}),
      "Accept-Ranges": "bytes",
      "Content-Type": MIME_CHO_PHEP.includes(tep.mime) ? tep.mime : "application/octet-stream",
      "Content-Length": String(tep.size),
      "Content-Disposition": `inline; filename="${manh[2]}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": CSP,
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
