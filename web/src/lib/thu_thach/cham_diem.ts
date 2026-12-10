/**
 * Chấm điểm, phân tích câu hỏi, nhập CSV (W4-L4): bọc các hàm SQL của migration `*_w4_l4_cham_diem.sql`, bằng token của CHÍNH người gọi
 * (SQL tự kiểm quyền: quản lý thử thách / admin / người chấm được gán). Không đáp án nào đi qua file này.
 */
import type { Kq, Rest } from "../supabase/rest";
import type { DongCsv, TrangThaiDiem } from "./diem";

export interface DongBangDiem {
  membership_id: string | null; student_code: string | null; full_name: string; class_name: string | null;
  attempt_no: number | null; final_score: number | null; source: "auto" | "manual" | "import" | null; status: TrangThaiDiem;
}
export interface MucPhanTich {
  question_id: string; kind: "mcq" | "numeric"; difficulty: string; stem: string | null; voided: boolean;
  n_seen: number; pct_correct: number | null; discrimination: number | null; flags: ("negative_discrimination" | "too_easy" | "too_hard")[];
}
export interface PhanTich {
  kind: "QUIZ" | "MEDIA"; n_attempts: number; min_n_flag: number; min_n_discrimination: number; items: MucPhanTich[];
  grader_gap: { n_pairs: number; avg_gap: number | null; warning: boolean; n_assigned: number; n_pending: number } | null;
}
export interface BaiCho {
  attempt_id: string; ma: string; slot: 1 | 2; my_score: number | null;
  media: { question_id: string; stem: string | null; path: string | null; media: string | null; duration_s: number | null }[];
}
export interface KqCsv {
  rows: { line: number; status: "ok" | "error"; code?: string; replaces?: boolean }[]; n_ok: number; n_error: number; committed: boolean;
}

export const docBangDiem = (r: Rest, challengeId: string) => r.rpc<DongBangDiem[]>("bang_diem_thu_thach", { p_challenge: challengeId });
export const docPhanTich = (r: Rest, challengeId: string) => r.rpc<PhanTich>("phan_tich_cau_hoi", { p_challenge: challengeId });
export const chotQuaHan = (r: Rest, challengeId: string) => r.rpc<{ da_chot: number }>("chot_qua_han", { p_challenge: challengeId });
export const phanCongCham = (r: Rest, challengeId: string) => r.rpc<{ da_gan: number }>("phan_cong_cham", { p_challenge: challengeId });
export const hangDoiCham = (r: Rest, challengeId: string) => r.rpc<BaiCho[]>("hang_doi_cham", { p_challenge: challengeId });
export const chamBai = (r: Rest, attemptId: string, diem: number) => r.rpc<{ da_cham: number; can: number }>("cham_bai", { p_attempt: attemptId, p_diem: diem });
export const huyCauHoi = (r: Rest, questionId: string, huy: boolean, lyDo: string) =>
  r.rpc<{ da_cham_lai: number; khong_doi: boolean }>("huy_cau_hoi", { p_question: questionId, p_huy: huy, p_ly_do: lyDo.slice(0, 500) });
export const nhapDiemCsv = (r: Rest, termId: string, rows: DongCsv[], commit: boolean): Promise<Kq<KqCsv>> =>
  r.rpc<KqCsv>("nhap_diem_csv", { p_term: termId, p_rows: rows, p_commit: commit });

/** Quản trị trường của học kỳ (chỉ để quyết định hiện nút huỷ câu: SQL vẫn kiểm lại). */
export async function laAdminHocKy(r: Rest, termId: string): Promise<boolean> {
  const k = await r.rpc<boolean>("term_admin", { t: termId });
  return k.ok && k.data === true;
}

/**
 * URL ký sẵn (10 phút) để người chấm xem bài quay/chụp trong kho riêng `challenge-media`, bằng token của CHÍNH người chấm
 * (policy storage cho phép chủ bài, người chấm được gán và admin). Trả null khi kho không trả URL.
 * Cần dự án Supabase thật để chạy; kiểm thử dùng `fetch` giả.
 */
export async function kyUrlMedia(cfg: { url: string; anonKey: string }, token: string, duongDan: string, goi: typeof fetch = fetch): Promise<string | null> {
  if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,100}$/.test(duongDan)) return null;
  try {
    const res = await goi(`${cfg.url}/storage/v1/object/sign/challenge-media/${duongDan}`, {
      method: "POST", cache: "no-store", body: JSON.stringify({ expiresIn: 600 }),
      headers: { apikey: cfg.anonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    if (!res.ok) return null;
    const b = (await res.json()) as { signedURL?: unknown };
    if (typeof b.signedURL !== "string") return null;
    return b.signedURL.startsWith("http") ? b.signedURL : `${cfg.url}/storage/v1${b.signedURL.startsWith("/") ? "" : "/"}${b.signedURL}`;
  } catch {
    return null;
  }
}
