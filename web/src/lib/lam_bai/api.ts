/**
 * Cầu nối giữa trình duyệt của học sinh và Supabase (token nằm trong cookie, trình duyệt không tự gọi được RPC):
 * một hàm thuần nhận hành động + thân yêu cầu, gọi đúng MỘT hàm SQL của W4 bằng token của CHÍNH học sinh, trả `{status, body}`.
 * Chỉ truyền các trường trong danh sách trắng (tên tham số SQL do ta đặt, không do người gọi). File này không nhập gì từ
 * `lib/thu_thach/*`: không có đường nào tới đáp án.
 */
import { randomUUID } from "node:crypto";
import { UUID } from "../portal/dieu_huong";
import { Rest, type CauHinhRest, type Loi } from "../supabase/rest";
import { DUONG_DAN_KHO, TOI_DA_BYTE, tenTepKho } from "./trang_thai";

export const TOI_DA_THAN = 4000;
export type HanhDong = "bat-dau" | "lay-de" | "luu-cau" | "nop-bai" | "bao-co" | "tai-len";
export const HANH_DONG: readonly HanhDong[] = ["bat-dau", "lay-de", "luu-cau", "nop-bai", "bao-co", "tai-len"];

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

export async function xuLyLamBai(
  hanhDong: string, thanText: string, cfg: CauHinhRest, token: string, goi: typeof fetch = fetch, ngauNhien: () => string = () => randomUUID(),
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
  const rest = new Rest(cfg, token, goi);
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
      let res: Response;
      try {
        res = await goi(`${cfg.url}/storage/v1/object/upload/sign/challenge-media/${path}`, {
          method: "POST", cache: "no-store", body: "{}",
          headers: { apikey: cfg.anonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-upsert": "false" },
        });
      } catch {
        return loi(503, "khong_ket_noi");
      }
      if (res.status === 401) return loi(401, "khong_dang_nhap");
      if (!res.ok) return loi(200, "khong_du_quyen");         // RLS của kho từ chối (không phải bài của em, hết giờ, đã nộp...)
      const j = (await res.json().catch(() => null)) as { url?: unknown } | null;
      const goc = "/object/upload/sign/challenge-media/";
      if (!j || typeof j.url !== "string" || !j.url.startsWith(goc + path + "?token=")) return loi(502, "loi_chung");
      return { status: 200, body: { ok: true, data: { upload_url: `${cfg.url}/storage/v1${j.url}`, path }, errors: [] } };
    }
  }
}
