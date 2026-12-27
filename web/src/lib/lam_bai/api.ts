/**
 * Cầu nối giữa trình duyệt của học sinh và CSDL (token nằm trong cookie, trình duyệt không tự gọi được RPC):
 * một hàm thuần nhận hành động + thân yêu cầu, gọi đúng MỘT hàm SQL của W4 bằng token của CHÍNH học sinh, trả `{status, body}`.
 * Chỉ truyền các trường trong danh sách trắng (tên tham số SQL do ta đặt, không do người gọi). File này không nhập gì từ
 * `lib/thu_thach/*`: không có đường nào tới đáp án.
 */
import { randomUUID } from "node:crypto";
import { UUID } from "../portal/dieu_huong";
import { Rest, type CauHinhRest, type Loi } from "../db/rest";
import { kiemNoiDung } from "./noi_dung_tep";
import { anhQuaLon } from "./kich_thuoc_anh";
import { goSieuDuLieu } from "./sieu_du_lieu";
import { DUONG_DAN_KHO, TOI_DA_BYTE, tenTepKho } from "./trang_thai";
import { goiCoNhatKy } from "../bao_mat/goi_co_nhat_ky";

export const TOI_DA_THAN = 4000;
export type HanhDong = "bat-dau" | "lay-de" | "luu-cau" | "nop-bai" | "bao-co" | "tai-len" | "xac-nhan-tep";
export const HANH_DONG: readonly HanhDong[] = ["bat-dau", "lay-de", "luu-cau", "nop-bai", "bao-co", "tai-len", "xac-nhan-tep"];

/** Phần kho tệp mà cầu nối cần (bản thật: `lib/media/kho.ts`, chỉ máy chủ). Không nhập trực tiếp để test chạy không cần Vercel Blob. */
export interface KhoTaiLen {
  kyTaiLen(path: string, mime: string, toiDa?: number): Promise<{ token: string; pathname: string }>;
  xemTep(path: string): Promise<{ size: number; mime: string } | null>;
  /** AV1: vài byte đầu của tệp, để đối chiếu với loại đã khai. */
  dauTep(path: string): Promise<Uint8Array | null>;
  ghiTep(path: string, attempt: string, tep: { size: number; mime: string }): Promise<boolean | void>;
}

export interface KqApi { status: number; body: { ok: boolean; data: unknown; errors: Loi[] } }
const loi = (status: number, code: string, params: Loi["params"] = {}): KqApi => ({ status, body: { ok: false, data: null, errors: [{ code, params }] } });
const MIME_CHO_PHEP = ["video/mp4", "video/webm", "video/quicktime", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

const dungUuid = (x: unknown): x is string => typeof x === "string" && UUID.test(x);
const nguyen = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x);

function ketQua(r: { ok: boolean; data: unknown; errors: Loi[] }): KqApi {
  if (!r.ok && r.errors[0]) {
    const ma = r.errors[0].code;
    // Lỗi hạ tầng (không phải kết quả nghiệp vụ của SQL) có mã HTTP riêng để trình duyệt phân biệt "mất mạng" với "bị từ chối".
    if (ma === "khong_dang_nhap") return { status: 401, body: { ok: false, data: null, errors: r.errors } };
    if (ma === "khong_ket_noi") return { status: 503, body: { ok: false, data: null, errors: r.errors } };
  }
  return { status: 200, body: { ok: r.ok, data: r.data, errors: r.errors } };
}

/** Học sinh (bằng token của chính em) còn được tải tệp lên đường dẫn này? Do hàm SQL media_upload_ok quyết. */
async function duocTaiLen(rest: Rest, path: string): Promise<KqApi | null> {
  const q = await rest.rpc<boolean>("media_upload_ok", { p_name: path });
  if (!q.ok) return ketQua(q).status === 200 ? loi(200, "khong_du_quyen") : ketQua(q);
  if (q.data !== true) return loi(200, "khong_du_quyen");   // không phải bài của em, hết giờ, đã nộp...
  return null;
}

/** AV1 (ASVS 5.2.4): giữ chỗ trong hạn mức tệp của học sinh. Cơ sở dữ liệu chưa có hàm này thì không hỏi được và cho qua. */
async function hetHanMuc(rest: Rest, path: string, byte: number): Promise<KqApi | null> {
  const han = await rest.rpc<boolean>("media_giu_cho", { p_name: path, p_bytes: byte });
  return han.ok && han.data === false ? loi(200, "het_han_muc_tep") : null;
}

export async function xuLyLamBai(
  hanhDong: string, thanText: string, cfg: CauHinhRest, token: string, goi: typeof fetch = fetch, ngauNhien: () => string = () => randomUUID(),
  kho: KhoTaiLen | null = null,
): Promise<KqApi> {
  if (!(HANH_DONG as readonly string[]).includes(hanhDong)) return loi(404, "khong_tim_thay");
  if (thanText.length > TOI_DA_THAN) return loi(413, "tep_khong_hop_le");
  let b: Record<string, unknown>;
  try {
    const g = JSON.parse(thanText || "{}");
    if (typeof g !== "object" || g === null || Array.isArray(g)) return loi(400, "du_lieu_sai");
    b = g as Record<string, unknown>;
  } catch {
    return loi(400, "du_lieu_sai");
  }
  const rest = new Rest(cfg, token, goiCoNhatKy(goi));
  switch (hanhDong as HanhDong) {
    case "bat-dau":
      if (!dungUuid(b.challenge)) return loi(400, "du_lieu_sai");
      return ketQua(await rest.rpc("bat_dau_thu_thach", { p_challenge: b.challenge }));
    case "lay-de":
      if (!dungUuid(b.attempt)) return loi(400, "du_lieu_sai");
      return ketQua(await rest.rpc("lay_de_thi", { p_attempt: b.attempt }));
    case "nop-bai":
      if (!dungUuid(b.attempt)) return loi(400, "du_lieu_sai");
      return ketQua(await rest.rpc("nop_bai", { p_attempt: b.attempt }));
    case "bao-co":
      if (!dungUuid(b.attempt) || !nguyen(b.tab_hidden) || b.tab_hidden < 0 || b.tab_hidden > 1000) return loi(400, "du_lieu_sai");
      return ketQua(await rest.rpc("bao_co", { p_attempt: b.attempt, p_tab_hidden: b.tab_hidden }));
    case "luu-cau":
      if (!dungUuid(b.attempt) || !dungUuid(b.question)) return loi(400, "du_lieu_sai");
      if (b.response !== null && (typeof b.response !== "object" || Array.isArray(b.response))) return loi(400, "du_lieu_sai");
      return ketQua(await rest.rpc("luu_cau", { p_attempt: b.attempt, p_question: b.question, p_response: b.response }));
    case "tai-len": {
      if (!dungUuid(b.attempt) || !dungUuid(b.question) || typeof b.type !== "string" || !MIME_CHO_PHEP.includes(b.type)) return loi(400, "du_lieu_sai");
      if (!nguyen(b.size) || b.size <= 0) return loi(400, "du_lieu_sai");
      if (b.size > TOI_DA_BYTE) return loi(200, "media_qua_lon", { toi_da_mb: 30 });
      const ten = tenTepKho(b.type, ngauNhien());
      if (!ten) return loi(500, "loi_chung");
      const path = `${b.attempt}/${b.question}/${ten}`;
      if (!DUONG_DAN_KHO.test(path)) return loi(500, "loi_chung");
      if (!kho) return loi(503, "chua_cau_hinh");
      const chan = (await duocTaiLen(rest, path)) ?? (await hetHanMuc(rest, path, b.size));
      if (chan) return chan;
      try {
        const k = await kho.kyTaiLen(path, b.type, b.size);
        return { status: 200, body: { ok: true, data: { client_token: k.token, pathname: k.pathname, path }, errors: [] } };
      } catch {
        return loi(503, "khong_ket_noi");
      }
    }
    case "xac-nhan-tep": {
      // Sau khi trình duyệt tải xong: máy chủ xem tệp THẬT trên kho rồi mới ghi sổ cái (media_kiem_tra chỉ tin sổ cái).
      if (!dungUuid(b.attempt) || !dungUuid(b.question) || typeof b.path !== "string") return loi(400, "du_lieu_sai");
      const path = b.path;
      if (!DUONG_DAN_KHO.test(path) || !path.startsWith(`${b.attempt}/${b.question}/`)) return loi(400, "du_lieu_sai");
      if (!kho) return loi(503, "chua_cau_hinh");
      const chan = await duocTaiLen(rest, path);
      if (chan) return chan;
      let tep: { size: number; mime: string } | null;
      try {
        tep = await kho.xemTep(path);
      } catch {
        return loi(503, "khong_ket_noi");
      }
      if (!tep) return loi(200, "tai_len_loi");
      if (tep.size > TOI_DA_BYTE) return loi(200, "media_qua_lon", { toi_da_mb: 30 });
      if (!Number.isInteger(tep.size) || tep.size <= 0 || !MIME_CHO_PHEP.includes(tep.mime)) return loi(200, "media_khong_hop_le");
      let dau: Uint8Array | null;
      try {
        dau = await kho.dauTep(path);
      } catch {
        return loi(503, "khong_ket_noi");
      }
      if (!dau || !kiemNoiDung(tep.mime, dau) || anhQuaLon(tep.mime, dau)) return loi(200, "media_khong_hop_le");
      // AV1 (ASVS 14.2.8): trang làm bài đã gỡ siêu dữ liệu trước khi tải; phần đầu tệp vẫn còn thì không nhận.
      if (goSieuDuLieu(tep.mime, dau) !== dau) return loi(200, "media_khong_hop_le");
      const day = await hetHanMuc(rest, path, tep.size);
      if (day) return day;
      try {
        // `false`: nộp bài hay hết giờ chen vào giữa lúc kiểm và lúc ghi.
        if ((await kho.ghiTep(path, b.attempt, tep)) === false) return loi(200, "khong_du_quyen");
      } catch (e) {
        if (String(e).includes("media_het_han_muc")) return loi(200, "het_han_muc_tep");
        return loi(503, "khong_ket_noi");
      }
      return { status: 200, body: { ok: true, data: { path, size_bytes: tep.size }, errors: [] } };
    }
  }
}
