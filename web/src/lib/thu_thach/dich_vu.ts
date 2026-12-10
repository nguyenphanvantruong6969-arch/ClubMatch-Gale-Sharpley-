/**
 * ĐỌC ĐÁP ÁN bằng khóa service role. File này là cửa DUY NHẤT đọc `question_key` trong web, và CHỈ được import từ
 * `app/[locale]/t/**` (giáo viên) và `app/api/thu-thach/**` (xuất JSON), sau khi `laNguoiQuanLy` (RLS của chính người gọi)
 * đã xác nhận người gọi quản lý thử thách. Giá trị khóa lấy từ biến môi trường máy chủ, không bao giờ vào gói trình duyệt.
 * Test `tests/thu_thach_khoa.test.ts` quét các import để chống lọt sang trang học sinh.
 */
import { cauHinhTuMoiTruong, Rest, type Kq } from "../supabase/rest";
import type { DapAn } from "./ngan_hang";

export function restDichVu(env: Record<string, string | undefined> = process.env, goi: typeof fetch = fetch): Rest | null {
  const cfg = cauHinhTuMoiTruong(env);
  const khoa = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return cfg && khoa ? new Rest(cfg, khoa, goi) : null;
}

interface HangKhoa { question_id: string; answer_key: unknown }

function hopLe(k: unknown): DapAn {
  if (typeof k !== "object" || k === null) return null;
  const o = k as Record<string, unknown>;
  if (typeof o.choice === "number") return { choice: o.choice };
  if (typeof o.value === "number") return { value: o.value, tolerance: typeof o.tolerance === "number" ? o.tolerance : 0 };
  return null;
}

/** Đáp án của các câu `ids` (đã thuộc thử thách mà người gọi quản lý). Đọc theo lô để URL không quá dài. */
export async function docDapAn(svc: Rest, ids: string[]): Promise<Kq<Map<string, DapAn>>> {
  const ra = new Map<string, DapAn>();
  for (let i = 0; i < ids.length; i += 40) {
    const r = await svc.select<HangKhoa>("question_key", `question_id=in.(${ids.slice(i, i + 40).join(",")})&select=question_id,answer_key`);
    if (!r.ok) return { ok: false, data: null, errors: r.errors };
    for (const h of r.data ?? []) ra.set(h.question_id, hopLe(h.answer_key));
  }
  return { ok: true, data: ra, errors: [] };
}
