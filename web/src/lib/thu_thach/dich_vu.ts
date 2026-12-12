/**
 * ĐỌC ĐÁP ÁN bằng cửa máy chủ bỏ qua RLS (`lib/db/admin.ts`, `server-only`, vai dịch vụ, tệp DUY NHẤT đọc
 * chuỗi nối CSDL). File này là cửa duy nhất đọc `question_key` trong web, và CHỈ được import từ `app/[locale]/t/**`
 * (giáo viên) và `app/api/thu-thach/**` (xuất JSON), sau khi `laNguoiQuanLy` (RLS của chính người gọi) đã xác nhận
 * người gọi quản lý thử thách. Test `tests/thu_thach_khoa.test.ts` quét các import để chống lọt sang trang học sinh.
 */
import type { DapAn } from "./ngan_hang";

interface HangKhoa { question_id: string; answer_key: unknown }

/** Phần tối thiểu `docDapAn` cần: đọc đáp án của một lô câu (test truyền bản giả). Lỗi thì ném. */
export interface KhachDichVu {
  docKhoa(ids: string[]): Promise<HangKhoa[]>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Cửa dịch vụ, hoặc null khi máy chủ chưa cấu hình (trang vẫn chạy, chỉ không điền sẵn đáp án đúng). Nạp động để file kiểm thử được. */
export async function khachDichVu(): Promise<KhachDichVu | null> {
  try {
    const { sqlDichVu } = await import("../db/admin");
    const sql = sqlDichVu();                                     // ném lỗi khi chưa cấu hình: coi như không có
    return {
      docKhoa: (ids) =>
        sql<HangKhoa>("select question_id::text, answer_key from public.question_key where question_id = any($1::uuid[])", [
          ids.filter((id) => UUID.test(id)),
        ]),
    };
  } catch {
    return null;
  }
}

function hopLe(k: unknown): DapAn {
  if (typeof k !== "object" || k === null) return null;
  const o = k as Record<string, unknown>;
  if (typeof o.choice === "number") return { choice: o.choice };
  if (typeof o.value === "number") return { value: o.value, tolerance: typeof o.tolerance === "number" ? o.tolerance : 0 };
  return null;
}

export type KqDapAn = { ok: true; data: Map<string, DapAn> } | { ok: false; data: null };

/** Đáp án của các câu `ids` (đã thuộc thử thách mà người gọi quản lý). Đọc theo lô cho truy vấn gọn. */
export async function docDapAn(svc: KhachDichVu, ids: string[]): Promise<KqDapAn> {
  const ra = new Map<string, DapAn>();
  for (let i = 0; i < ids.length; i += 40) {
    let hang: HangKhoa[];
    try {
      hang = await svc.docKhoa(ids.slice(i, i + 40));
    } catch {
      return { ok: false, data: null };
    }
    for (const h of hang) ra.set(h.question_id, hopLe(h.answer_key));
  }
  return { ok: true, data: ra };
}
