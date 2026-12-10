/**
 * Logic thuần của màn hình làm bài (W4-L3): kiểu dữ liệu máy chủ trả về, đồng hồ theo giờ MÁY CHỦ, dựng thân yêu cầu lưu câu,
 * kiểm tra tệp MEDIA ở trình duyệt (hàng rào sớm; máy chủ và kho kiểm lại bằng SQL).
 * File này KHÔNG nhập gì từ `lib/thu_thach/*` (soạn đề, đáp án): học sinh không có đường nào tới đó.
 */
import type { Loi } from "../supabase/rest";

export interface CauLamBai {
  id: string;
  kind: "mcq" | "numeric" | "upload";
  points: number;
  /** `options` đã xáo, mỗi lựa chọn có chỉ số gốc `id` (gửi chỉ số này khi trả lời). Không có đáp án đúng. */
  body: { stem?: string; options?: { id: number; text: string }[] };
  response: unknown;
  timed_out: boolean;
  answered: boolean;
}

export interface DeThi {
  attempt_id: string;
  challenge_id: string;
  attempt_no: number;
  kind: "QUIZ" | "MEDIA";
  started_at: string;
  deadline_at: string;
  submitted_at: string | null;
  per_question_sec: number | null;
  current_question_id: string | null;
  current_question_started_at: string | null;
  server_now: string;
  resumed?: boolean;
  questions: CauLamBai[];
}

export const NGUONG_CAN_NHAC = 3;

/** Độ lệch (ms) giữa giờ máy chủ và giờ máy học sinh: cộng vào `Date.now()` để có giờ máy chủ ước lượng. */
export function tinhLech(serverNowIso: string, clientNowMs: number): number {
  const s = Date.parse(serverNowIso);
  return Number.isFinite(s) ? s - clientNowMs : 0;
}

/** Số giây còn lại đến hạn (theo giờ máy chủ ước lượng); không âm; hạn hỏng = 0. */
export function conLaiGiay(deadlineIso: string, lechMs: number, clientNowMs: number): number {
  const d = Date.parse(deadlineIso);
  if (!Number.isFinite(d)) return 0;
  return Math.max(0, Math.ceil((d - (clientNowMs + lechMs)) / 1000));
}

/** "Còn khoảng N phút" cho đồng hồ bình tĩnh: làm tròn LÊN phút; `duoi1` khi còn dưới 1 phút; `het` khi hết. */
export function moTaConLai(giay: number): { loai: "het" | "duoi1" | "phut"; phut: number } {
  if (giay <= 0) return { loai: "het", phut: 0 };
  if (giay < 60) return { loai: "duoi1", phut: 0 };
  return { loai: "phut", phut: Math.ceil(giay / 60) };
}

/** Giờ đóng bài hiển thị cố định theo giờ Việt Nam: "08:30". */
export function gioVn(iso: string): string {
  const d = Date.parse(iso);
  if (!Number.isFinite(d)) return "";
  return new Date(d + 7 * 3600_000).toISOString().slice(11, 16);
}

/** Câu hiện tại (câu chưa trả lời đầu tiên theo thứ tự của máy chủ); null khi đã hết câu. */
export function cauHienTai(de: DeThi): CauLamBai | null {
  return de.questions.find((q) => q.id === de.current_question_id) ?? null;
}

/** Số giây còn lại của CÂU hiện tại; null khi bài không giới hạn theo câu (MEDIA). */
export function conLaiCauGiay(de: DeThi, lechMs: number, clientNowMs: number): number | null {
  if (!de.per_question_sec || !de.current_question_started_at) return null;
  const bd = Date.parse(de.current_question_started_at);
  if (!Number.isFinite(bd)) return null;
  return Math.ceil((bd + de.per_question_sec * 1000 - (clientNowMs + lechMs)) / 1000);
}

/** Số nhập cho câu điền số: chấp nhận dấu phẩy thập phân kiểu Việt ("3,5"); rỗng, chữ, vô cực -> null. */
export function docSo(chuoi: string): number | null {
  const s = chuoi.trim().replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

/** Thân `luu_cau` từ lựa chọn của học sinh; null = chưa trả lời được (nút lưu bị khóa). */
export function thanTraLoi(cau: CauLamBai, nhap: { choice?: number | null; so?: string; media?: { path: string; media: "video" | "photo"; duration_s?: number } | null }): unknown | null {
  if (cau.kind === "mcq") return typeof nhap.choice === "number" && cau.body.options?.some((o) => o.id === nhap.choice) ? { choice: nhap.choice } : null;
  if (cau.kind === "numeric") {
    const v = docSo(nhap.so ?? "");
    return v === null ? null : { value: v };
  }
  return nhap.media ?? null;
}

// ------------------------------------------------------------------ MEDIA ở trình duyệt
export const TOI_DA_BYTE = 31_457_280;
export const TOI_DA_GIAY_VIDEO = 30;
const MIME_VIDEO = ["video/mp4", "video/webm", "video/quicktime"];
const MIME_ANH = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export interface TepChon { size: number; type: string; name: string }

/** Hàng rào sớm cho tệp vừa chọn. `thoiLuongGiay` lấy từ thẻ video (chỉ khi là video). Trả lỗi `{code, params}` hoặc null. */
export function kiemTraTep(t: TepChon, thoiLuongGiay: number | null): Loi | null {
  const laVideo = MIME_VIDEO.includes(t.type);
  const laAnh = MIME_ANH.includes(t.type);
  if (!laVideo && !laAnh) return { code: "media_khong_hop_le", params: {} };
  if (t.size <= 0) return { code: "media_khong_hop_le", params: {} };
  if (t.size > TOI_DA_BYTE) return { code: "media_qua_lon", params: { toi_da_mb: 30 } };
  if (laVideo) {
    if (thoiLuongGiay === null || !Number.isFinite(thoiLuongGiay) || thoiLuongGiay <= 0) return { code: "media_khong_hop_le", params: {} };
    if (thoiLuongGiay > TOI_DA_GIAY_VIDEO) return { code: "media_qua_dai", params: { toi_da_giay: TOI_DA_GIAY_VIDEO } };
  }
  return null;
}

export const loaiMedia = (type: string): "video" | "photo" => (type.startsWith("video/") ? "video" : "photo");

const DUOI: Record<string, string> = {
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif",
};
/** Tên tệp trong kho: ngẫu nhiên (không bao giờ ghi đè), chỉ ký tự an toàn, đuôi theo MIME. */
export function tenTepKho(type: string, ngauNhien: string): string | null {
  const duoi = DUOI[type];
  const goc = ngauNhien.replace(/[^A-Za-z0-9]/g, "").slice(0, 24);
  return duoi && goc.length >= 8 ? `${goc}.${duoi}` : null;
}

export const DUONG_DAN_KHO = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,100}$/;

/** Mã lượt dùng cho `lay-de`: lượt ĐANG GIỮ trong bộ nhớ (vừa bắt đầu hoặc vừa làm lại) thắng lượt cũ lúc dựng trang (có thể null hoặc đã nộp). */
export const idLuotHienTai = (de: { attempt_id: string } | null, luot: { id: string } | null): string | undefined => de?.attempt_id ?? luot?.id;

// ------------------------------------------------------------------ lỗi
/** Mã lỗi từ lời gọi mạng thất bại (không phải lỗi nghiệp vụ). */
export const LOI_MANG: Loi = { code: "khong_ket_noi", params: {} };

/** Lỗi nào là "mất mạng, thử lại được" (giữ nguyên màn hình, không mất bài). */
export const laLoiTamThoi = (l: Loi) => l.code === "khong_ket_noi" || l.code === "loi_chung";

/** Lỗi kết thúc bài (không thể làm tiếp): màn hình chuyển sang trạng thái đã nộp / hết giờ. */
export const laLoiKetThuc = (l: Loi) => ["het_gio", "da_nop", "qua_han_nop"].includes(l.code);

// ------------------------------------------------------------------ chuyển trạng thái sau khi lưu một câu
export interface DuLieuLuu {
  answered: number;
  total: number;
  next_question_id: string | null;
  timed_out: boolean;
  fast: boolean;
  server_now: string;
}

export type ManHinh = "dangLam" | "xacNhan" | "daNop";

/** Màn hình đúng với một bộ đề: đã nộp, đang làm câu nào đó, hay đã trả lời hết và chờ bấm nộp. */
export function manHinhTuDe(de: DeThi): ManHinh {
  if (de.submitted_at) return "daNop";
  return de.current_question_id ? "dangLam" : "xacNhan";
}

/**
 * Áp kết quả `luu_cau` vào bộ đề đang giữ ở trình duyệt: câu vừa lưu thành đã trả lời (hoặc hết giờ), câu kế do MÁY CHỦ chỉ,
 * giờ bắt đầu câu kế = giờ máy chủ lúc lưu. Trình duyệt không tự đoán câu kế.
 */
export function apDungKetQuaLuu(de: DeThi, cauId: string, response: unknown, d: DuLieuLuu): DeThi {
  return {
    ...de,
    server_now: d.server_now,
    current_question_id: d.next_question_id,
    current_question_started_at: d.next_question_id ? d.server_now : null,
    questions: de.questions.map((q) => (q.id === cauId ? { ...q, answered: true, timed_out: d.timed_out, response: d.timed_out ? null : response } : q)),
  };
}

/** Số câu đã trả lời (kể cả hết giờ) và tổng. */
export const tienDo = (de: DeThi) => ({ xong: de.questions.filter((q) => q.answered).length, tong: de.questions.length });
