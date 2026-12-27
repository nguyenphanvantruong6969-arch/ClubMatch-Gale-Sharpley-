import "server-only";
import { HAN_CHO_MS } from "../bao_mat/han_cho";
import { coGhiLoi } from "../bao_mat/nhat_ky_bao_mat";
import { BlobNotFoundError, del, get, head, list } from "@vercel/blob";
import { generateClientTokenFromReadWriteToken } from "@vercel/blob/client";
import { sqlDichVu } from "@/lib/db/admin";
import { SO_BYTE_DOC_ANH } from "@/lib/lam_bai/kich_thuoc_anh";

/**
 * Kho tệp MEDIA trên Vercel Blob (kho RIÊNG TƯ). Chỉ máy chủ giữ khoá đọc-ghi; trình duyệt chỉ nhận một token tải lên
 * ngắn hạn cho ĐÚNG một đường dẫn, đúng một MIME, tối đa 30 MiB, không ghi đè. Quyền (chủ bài, người chấm, admin) do
 * hàm SQL quyết, gọi trước khi tới đây (`lib/lam_bai/api.ts`, `lib/media/phuc_vu.ts`).
 */
export const TIEN_TO = "challenge-media/";
const TOI_DA = 31_457_280;
const HAN_TOKEN_MS = 10 * 60 * 1000;

export interface TepKho { size: number; mime: string }
export interface TepDoc { stream: ReadableStream<Uint8Array>; size: number; mime: string; contentRange: string | null }
export interface KhoMedia {
  /** Token tải lên cho trình duyệt (một đường dẫn, một MIME, 10 phút). */
  kyTaiLen(path: string, mime: string, toiDa?: number): Promise<{ token: string; pathname: string }>;
  /** Tệp đã có trên kho? Kích thước + MIME do KHO báo. null nếu chưa có. */
  xemTep(path: string): Promise<TepKho | null>;
  /** Vài byte đầu của tệp đã có trên kho (AV1: đối chiếu loại). null nếu không đọc được. */
  dauTep(path: string): Promise<Uint8Array | null>;
  /** Ghi sổ cái public.media_object (vai service_role), sau khi đã xem tệp thật. */
  ghiTep(path: string, attempt: string, tep: TepKho): Promise<boolean>;
  /** Đọc tệp để phục vụ lại (sau khi đã kiểm quyền đọc), có thể một khoảng byte (Safari cần để phát video). null nếu không có. */
  docTep(path: string, khoang?: string | null): Promise<TepDoc | null>;
}

/**
 * AV1 (ASVS 15.4.2): kiểm lại lượt làm và ghi sổ trong một giao dịch (`media_xac_nhan`). `false` = lượt đã nộp hay hết giờ.
 * Cơ sở dữ liệu chưa chạy migration đó (mã 42883) thì ghi như trước.
 */
export async function ghiSoCai(sql: ReturnType<typeof sqlDichVu>, path: string, attempt: string, tep: TepKho): Promise<boolean> {
  try {
    const [r] = await sql<{ duoc: boolean }>("select public.media_xac_nhan($1, $2::uuid, $3, $4) as duoc", [path, attempt, tep.size, tep.mime]);
    return r.duoc;
  } catch (loi) {
    if ((loi as { code?: unknown }).code !== "42883") throw loi;
    await sql(
      "insert into public.media_object (path, attempt_id, size_bytes, mime) values ($1, $2::uuid, $3, $4) on conflict (path) do nothing",
      [path, attempt, tep.size, tep.mime],
    );
    return true;
  }
}

export function khoMedia(env: Record<string, string | undefined> = process.env): KhoMedia | null {
  const token = env.BLOB_READ_WRITE_TOKEN ?? "";
  if (!/^vercel_blob_rw_[A-Za-z0-9_]+$/.test(token)) return null;
  let sql: ReturnType<typeof sqlDichVu>;
  try {
    sql = sqlDichVu(env as NodeJS.ProcessEnv);
  } catch {
    return null;
  }
  return ghiLoiKho({
    async kyTaiLen(path, mime, toiDa = TOI_DA) {
      const pathname = TIEN_TO + path;
      const t = await generateClientTokenFromReadWriteToken({
        token, pathname, allowedContentTypes: [mime], maximumSizeInBytes: Math.min(toiDa, TOI_DA),
        validUntil: Date.now() + HAN_TOKEN_MS, addRandomSuffix: false, allowOverwrite: false,
      });
      return { token: t, pathname };
    },
    async xemTep(path) {
      try {
        const h = await head(TIEN_TO + path, { token, abortSignal: AbortSignal.timeout(HAN_CHO_MS.kho) });
        return { size: h.size, mime: h.contentType };
      } catch (e) {
        if (e instanceof BlobNotFoundError) return null;
        throw e;
      }
    },
    async dauTep(path) {
      const r = await get(TIEN_TO + path, { access: "private", token, useCache: false, headers: { range: `bytes=0-${SO_BYTE_DOC_ANH - 1}` }, abortSignal: AbortSignal.timeout(HAN_CHO_MS.kho) });
      if (!r || r.statusCode !== 200) return null;
      return new Uint8Array(await new Response(r.stream).arrayBuffer()).subarray(0, SO_BYTE_DOC_ANH);
    },
    ghiTep: (path, attempt, tep) => ghiSoCai(sql, path, attempt, tep),
    async docTep(path, khoang) {
      try {
        const headers: Record<string, string> = khoang ? { range: khoang } : {};
        const r = await get(TIEN_TO + path, { access: "private", token, useCache: false, headers });
        if (!r || r.statusCode !== 200) return null;
        return { stream: r.stream, size: r.blob.size, mime: r.blob.contentType, contentRange: khoang ? r.headers.get("content-range") : null };
      } catch (e) {
        if (e instanceof BlobNotFoundError) return null;
        throw e;
      }
    },
  });
}

/** AV2 (ASVS 16.3.4): kho tệp hay lời ghi sổ hỏng thì có một dòng nhật ký (tệp không có không phải là hỏng). */
function ghiLoiKho(k: KhoMedia): KhoMedia {
  const g = <A extends unknown[], T>(f: (...a: A) => Promise<T>) => (...a: A) => coGhiLoi("/kho-tep", "kho_tep", () => f(...a));
  return { kyTaiLen: g(k.kyTaiLen), xemTep: g(k.xemTep), dauTep: g(k.dauTep), ghiTep: g(k.ghiTep), docTep: g(k.docTep) };
}

/**
 * LT2: xoá hẳn trên kho các mục trong hàng đợi (tương đối với TIEN_TO). Mục kết thúc bằng "/" là THƯ MỤC của một lượt làm:
 * liệt kê mọi tệp trong đó (kể cả tệp đã tải lên mà chưa xác nhận) rồi xoá. null nếu chưa cấu hình kho.
 */
export function xoaBlobMedia(env: Record<string, string | undefined> = process.env): ((muc: string[]) => Promise<void>) | null {
  const token = env.BLOB_READ_WRITE_TOKEN ?? "";
  if (!/^vercel_blob_rw_[A-Za-z0-9_]+$/.test(token)) return null;
  return async (muc) => {
    const duong: string[] = [];
    for (const m of muc) {
      if (!m.endsWith("/")) { duong.push(TIEN_TO + m); continue; }
      let cursor: string | undefined;
      do {
        const r = await list({ prefix: TIEN_TO + m, cursor, limit: 1000, token });
        duong.push(...r.blobs.map((b) => b.pathname));
        cursor = r.hasMore ? r.cursor : undefined;
      } while (cursor);
    }
    if (duong.length) await del(duong, { token });
  };
}
