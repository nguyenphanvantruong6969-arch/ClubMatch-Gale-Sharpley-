// CK1: sự đồng ý về cookie và đo lường, lưu ở một cookie của chính ClubMatch (`cm_dong_y`). Hàm thuần, test gọi thẳng.
// Nguyên tắc (Nghị định 13/2023 Điều 11 và Điều 20; khuyến nghị CNIL về nút từ chối ngang hàng và rút lại dễ như đồng ý):
//  1. Mặc định TỪ CHỐI. Không trả lời, cookie hỏng, hết hạn hay phiên bản cũ đều tính là chưa đồng ý (không phải đồng ý).
//  2. Chỉ có một loại tuỳ chọn: đo lường (PostHog). Cookie thiết yếu (phiên đăng nhập, thiết bị, chế độ sáng / đêm) không cần hỏi.
//  3. Tín hiệu "không theo dõi" của trình duyệt (GPC, DNT) luôn thắng: đo lường tắt dù cookie nói đồng ý.
//  4. Hết hạn sau 180 ngày thì hỏi lại; đổi PHIEN_BAN_DONG_Y (đổi nội dung xử lý) thì mọi người được hỏi lại.
import { docChuoiCookie, tenCookie } from "@/lib/bao_mat/ten_cookie";
import { duocPhepPhanTich } from "@/lib/phan_tich/cau_hinh";

export const TEN_COOKIE_DONG_Y = "cm_dong_y";
export const PHIEN_BAN_DONG_Y = 1;
export const HAN_NGAY = 180;
export const HAN_GIAY = HAN_NGAY * 86400;
/** Sự kiện trình duyệt: đồng ý vừa đổi (PhanTich nghe) / yêu cầu mở lại hộp cài đặt (nút ở chân trang). */
export const SU_KIEN_DONG_Y_DOI = "cm:dong-y-doi";
export const SU_KIEN_MO_CAI_DAT = "cm:mo-cai-dat-cookie";

export type DongYCookie = { phanTich: boolean; luc: number };

type Nav = { globalPrivacyControl?: boolean; doNotTrack?: string | null } | undefined | null;

const MAU = /^v(\d{1,3})\.pt([01])\.t(\d{1,12})$/;

/** Chuỗi lưu trong cookie, ví dụ `v1.pt0.t1797852000` (t = giây từ 1970). */
export function maHoaDongY(d: DongYCookie): string {
  return `v${PHIEN_BAN_DONG_Y}.pt${d.phanTich ? 1 : 0}.t${Math.floor(d.luc / 1000)}`;
}

/** Đọc từ chuỗi `document.cookie` hoặc header Cookie. null = chưa có lựa chọn hợp lệ (phải hỏi). */
export function docDongY(cookie: string | null | undefined, bay_gio: number): DongYCookie | null {
  const v = docChuoiCookie(cookie, TEN_COOKIE_DONG_Y);
  if (v === undefined) return null;
  const k = MAU.exec(v);
  if (!k || Number(k[1]) !== PHIEN_BAN_DONG_Y) return null;
  const luc = Number(k[3]) * 1000;
  // Thời điểm ở tương lai (đồng hồ lệch hay bị sửa tay) hoặc quá hạn: hỏi lại.
  if (!Number.isFinite(luc) || luc > bay_gio + 86400_000 || bay_gio - luc > HAN_GIAY * 1000) return null;
  return { phanTich: k[2] === "1", luc };
}

/** Chuỗi để ghi vào `document.cookie`. `https` = trang đang chạy qua HTTPS (thêm Secure). */
export function ghiDongY(d: DongYCookie, https: boolean): string {
  return `${tenCookie(TEN_COOKIE_DONG_Y, https)}=${maHoaDongY(d)}; Path=/; Max-Age=${HAN_GIAY}; SameSite=Lax${https ? "; Secure" : ""}`;
}

/** Chuỗi xoá cookie đồng ý (hỏi lại từ đầu): cả tên mới và tên cũ, để bản cũ không được đọc lại. Ghi lần lượt từng chuỗi. */
export function xoaDongY(https: boolean): string[] {
  const het = (ten: string) => `${ten}=; Path=/; Max-Age=0; SameSite=Lax${https ? "; Secure" : ""}`;
  return [...new Set([tenCookie(TEN_COOKIE_DONG_Y, https), TEN_COOKIE_DONG_Y])].map(het);
}

/** Được tải công cụ đo lường không: phải có đồng ý còn hạn VÀ trình duyệt không gửi tín hiệu "không theo dõi". */
export function duocDoLuong(d: DongYCookie | null, nav: Nav): boolean {
  return d !== null && d.phanTich && duocPhepPhanTich(nav);
}

/** Có cần hiện hộp hỏi không (chưa có lựa chọn hợp lệ). */
export const canHoi = (d: DongYCookie | null) => d === null;
