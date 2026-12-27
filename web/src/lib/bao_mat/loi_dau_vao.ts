import type { Loi } from "../db/rest";
import { ghiDauVaoSai } from "./nhat_ky_bao_mat";

/** Không phải dữ liệu người gửi sai: máy chủ thiếu cấu hình, phiên hết hạn (đã có dòng khác) hay lỗi chung. */
const KHONG_GHI = new Set(["chua_cau_hinh", "khong_dang_nhap", "khong_ket_noi", "loi_chung"]);

/**
 * AV2 (ASVS 16.3.3): dựng lỗi cho dữ liệu bị ứng dụng loại TRƯỚC khi gọi cơ sở dữ liệu, và ghi một dòng (chỉ mã lỗi và đường,
 * không bao giờ giá trị người dùng gõ). Lỗi do cơ sở dữ liệu trả thì `goiCoNhatKy` đã ghi.
 */
export function loiDauVao(duong: string, code: string, params: Loi["params"] = {}): Loi {
  if (!KHONG_GHI.has(code)) ghiDauVaoSai(duong, code);
  return { code, params };
}

/** Trường ẩn của biểu mẫu (ngôn ngữ, trường, học kỳ) sai dạng: trang thật không bao giờ gửi vậy. Ghi rồi đưa về trang đầu. */
export function veTrangDau(duong: string): "/" {
  ghiDauVaoSai(duong, "bieu_mau_bi_sua");
  return "/";
}
