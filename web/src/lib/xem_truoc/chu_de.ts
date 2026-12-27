/**
 * BT1: chủ đề của câu lạc bộ, chỉ để học sinh thấy đúng hình bên cạnh tên. Người phụ trách hoặc quản trị trường chọn; ứng dụng chỉ gợi ý theo tên
 * cho người chọn, học sinh không bao giờ thấy phần gợi ý. Không đi vào phân bổ, điểm hay nguyện vọng.
 */
import type { Rest } from "../db/rest";

export const CHU_DE = [
  "robot", "lap_trinh", "khoa_hoc", "thien_van", "toan", "tieng_anh", "tranh_bien", "doc_sach", "bao_chi", "bong_ro", "bong_da", "cau_long",
  "co_vua", "nhay", "am_nhac", "guitar", "san_khau", "my_thuat", "nhiep_anh", "nau_an", "lam_vuon", "tinh_nguyen", "khac",
] as const;
export type ChuDe = (typeof CHU_DE)[number];

export const laChuDe = (x: unknown): x is ChuDe => typeof x === "string" && (CHU_DE as readonly string[]).includes(x);

/** Tên có từ nào thì gợi ý chủ đề nào. Thứ tự quan trọng: chủ đề hẹp đứng trước («Lập trình robot» là robot, «English Debate» là tranh biện). */
const TU_KHOA: readonly (readonly [ChuDe, readonly string[]])[] = [
  ["co_vua", ["cờ vua", "chess"]],
  ["cau_long", ["cầu lông", "badminton"]],
  ["bong_ro", ["bóng rổ", "basketball"]],
  ["bong_da", ["bóng đá", "football", "soccer", "futsal"]],
  ["guitar", ["guitar", "ghi ta", "ghita"]],
  ["robot", ["robot", "robotics"]],
  ["lap_trinh", ["lập trình", "tin học", "khoa học máy tính", "coding", "programming"]],
  ["tranh_bien", ["tranh biện", "hùng biện", "phản biện", "debate"]],
  ["thien_van", ["thiên văn", "astronomy"]],
  ["nhiep_anh", ["nhiếp ảnh", "photography"]],
  ["bao_chi", ["báo chí", "truyền thông", "phóng viên", "media", "journalism"]],
  ["san_khau", ["sân khấu", "kịch", "drama", "theatre", "theater"]],
  ["my_thuat", ["mỹ thuật", "mĩ thuật", "hội họa", "hội hoạ", "vẽ", "art"]],
  ["nhay", ["nhảy", "múa", "khiêu vũ", "vũ đạo", "dance"]],
  ["am_nhac", ["âm nhạc", "hợp xướng", "thanh nhạc", "ca hát", "hát", "music", "choir"]],
  ["nau_an", ["nấu ăn", "ẩm thực", "làm bánh", "bếp", "cooking"]],
  ["lam_vuon", ["làm vườn", "vườn", "cây xanh", "gardening"]],
  ["tinh_nguyen", ["tình nguyện", "thiện nguyện", "volunteer", "volunteering"]],
  ["doc_sach", ["đọc sách", "sách", "văn học", "reading"]],
  ["tieng_anh", ["tiếng anh", "anh ngữ", "anh văn", "english"]],
  ["toan", ["toán", "math", "maths"]],
  ["khoa_hoc", ["khoa học", "vật lý", "vật lí", "hóa học", "hoá học", "sinh học", "stem", "science"]],
];

const tach = (s: string) => ` ${s.normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;
const boDau = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d").replaceAll("Đ", "D");

/** Gợi ý chủ đề từ tên câu lạc bộ; không chắc thì null. So nguyên từ, có dấu («An toàn giao thông» không phải Toán). */
export function goiYChuDe(ten: string): ChuDe | null {
  const chu = tach(ten);
  // Tên gõ không dấu («Bong ro»): so cả bản bỏ dấu, nhưng chỉ với cụm từ hai chữ trở lên, vì một chữ không dấu quá dễ trùng.
  const khongDau = boDau(ten) === ten.normalize("NFD");
  for (const [ma, tu] of TU_KHOA) {
    if (tu.some((x) => chu.includes(` ${x} `) || (khongDau && x.includes(" ") && chu.includes(` ${boDau(x)} `)))) return ma;
  }
  return null;
}

/** Chủ đề đã lưu theo câu lạc bộ (thiếu = chưa chọn). Đọc lỗi, kể cả khi chưa chạy migration, trả null: trang bỏ phần chủ đề và chạy như trước. */
export async function docChuDe(rest: Rest, ids: readonly string[]): Promise<Map<string, ChuDe> | null> {
  if (!ids.length) return new Map();
  const r = await rest.select<{ club_id: string; chu_de: string | null }>("club_gioi_thieu", `club_id=in.(${ids.join(",")})&select=club_id,chu_de`);
  if (!r.ok) return null;
  return new Map((r.data ?? []).flatMap((x) => (laChuDe(x.chu_de) ? [[x.club_id, x.chu_de] as const] : [])));
}

/** Các cặp (câu lạc bộ, chủ đề) từ biểu mẫu; chuỗi trống = bỏ chủ đề. Sai dạng ở bất kỳ ô nào thì null. */
export function docFormChuDe(f: FormData, uuid: RegExp): { p_club: string[]; p_chu_de: string[] } | null {
  const club = f.getAll("clb").map(String);
  const ma = f.getAll("chu_de").map(String);
  if (!club.length || club.length > 200 || club.length !== ma.length) return null;
  return club.every((x) => uuid.test(x)) && ma.every((x) => x === "" || laChuDe(x)) ? { p_club: club, p_chu_de: ma } : null;
}
