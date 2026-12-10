/**
 * ĐỌC ĐÁP ÁN bằng client service role của W2 (`lib/supabase/admin.ts`, `server-only`, file DUY NHẤT đọc khóa). File này là cửa
 * duy nhất đọc `question_key` trong web, và CHỈ được import từ `app/[locale]/t/**` (giáo viên) và `app/api/thu-thach/**`
 * (xuất JSON), sau khi `laNguoiQuanLy` (RLS của chính người gọi) đã xác nhận người gọi quản lý thử thách.
 * Test `tests/thu_thach_khoa.test.ts` quét các import để chống lọt sang trang học sinh.
 */
import type { DapAn } from "./ngan_hang";

/** Phần tối thiểu của client PostgREST mà `docDapAn` dùng (supabase-js thỏa; test truyền bản giả). */
export interface KhachDichVu {
  from(bang: string): {
    select(cot: string): { in(cot: string, ids: string[]): PromiseLike<{ data: unknown[] | null; error: { message: string } | null }> };
  };
}

/** Client service role, hoặc null khi máy chủ chưa cấu hình khóa (trang vẫn chạy, chỉ không điền sẵn đáp án đúng). Nạp động để file kiểm thử được. */
export async function khachDichVu(): Promise<KhachDichVu | null> {
  try {
    const { createAdminClient } = await import("../supabase/admin");
    return createAdminClient() as unknown as KhachDichVu;       // ném lỗi khi chưa cấu hình: coi như không có
  } catch {
    return null;
  }
}

interface HangKhoa { question_id: string; answer_key: unknown }

function hopLe(k: unknown): DapAn {
  if (typeof k !== "object" || k === null) return null;
  const o = k as Record<string, unknown>;
  if (typeof o.choice === "number") return { choice: o.choice };
  if (typeof o.value === "number") return { value: o.value, tolerance: typeof o.tolerance === "number" ? o.tolerance : 0 };
  return null;
}

export type KqDapAn = { ok: true; data: Map<string, DapAn> } | { ok: false; data: null };

/** Đáp án của các câu `ids` (đã thuộc thử thách mà người gọi quản lý). Đọc theo lô để URL không quá dài. */
export async function docDapAn(svc: KhachDichVu, ids: string[]): Promise<KqDapAn> {
  const ra = new Map<string, DapAn>();
  for (let i = 0; i < ids.length; i += 40) {
    const r = await svc.from("question_key").select("question_id,answer_key").in("question_id", ids.slice(i, i + 40));
    if (r.error || !r.data) return { ok: false, data: null };
    for (const h of r.data as HangKhoa[]) ra.set(h.question_id, hopLe(h.answer_key));
  }
  return { ok: true, data: ra };
}
