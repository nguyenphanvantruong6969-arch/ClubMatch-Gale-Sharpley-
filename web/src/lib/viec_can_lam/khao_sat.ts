/**
 * BS1: mục "Khảo sát tuần 3" trong danh sách Việc cần làm của học sinh. Logic thuần, không đọc giờ hệ thống:
 * chỉ hiện khi cửa sổ đang mở; `conLai` là số CLB em đang học mà chưa trả lời.
 */
import type { KhaoSatCuaToi } from "../phan_bo/khao_sat";

export interface MucKhaoSat {
  hien: boolean;
  conLai: number;
  tong: number;
  dongLuc: string | null;
}

export function mucKhaoSat(d: KhaoSatCuaToi | null | undefined): MucKhaoSat {
  if (!d || d.trang_thai !== "dang_mo" || d.clb.length === 0) return { hien: false, conLai: 0, tong: 0, dongLuc: null };
  return { hien: true, conLai: d.clb.filter((c) => !c.da_tra_loi).length, tong: d.clb.length, dongLuc: d.dong };
}
