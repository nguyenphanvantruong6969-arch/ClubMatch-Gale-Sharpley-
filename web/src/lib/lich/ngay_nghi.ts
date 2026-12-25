/**
 * NC1: ngày nghỉ chung của cả trường, do quản trị nhập ở trang lịch sinh hoạt. Khớp các hàm SQL trong migration
 * 20261227100000_nc1_ngay_nghi.sql (`them_ngay_nghi`, `xoa_ngay_nghi`, `bao_ngay_nghi`, `lich_hoc_ky`). Quyền và giới hạn nằm ở SQL.
 */
export const NGHI_MAX = { ten: 100, soNgay: 60 } as const;

export type NgayNghi = {
  id: string; ten: string; tu: string; den: string; da_bao: boolean;
  /** Số buổi câu lạc bộ rơi vào đợt nghỉ và số người sẽ nhận tin. */
  so_buoi: number; so_nguoi: number;
  /** Số người đã nhận tin; gỡ đợt nghỉ thì đúng những người này được báo lại. */
  so_da_bao: number;
};

/** «22/12/2026»: ngắn để khoảng ngày nằm gọn một dòng, ở trang quản trị và trong tin. */
export const ngayGon = (iso: string, l: string) => new Intl.DateTimeFormat(l === "en" ? "en-GB" : "vi-VN", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" })
  .format(new Date(`${iso}T00:00:00Z`));

const PHA_GUI = ["PUBLISHED", "APPEAL", "MONITORING"];

/** Đợt còn đang hoặc sắp nghỉ đứng trước, gần nhất lên đầu; đợt đã qua mới nhất lên đầu. */
export function chiaNgayNghi(ds: NgayNghi[], homNay: string): { toi: NgayNghi[]; qua: NgayNghi[] } {
  return {
    toi: ds.filter((n) => n.den >= homNay).sort((a, b) => a.tu.localeCompare(b.tu)),
    qua: ds.filter((n) => n.den < homNay).sort((a, b) => b.tu.localeCompare(a.tu)),
  };
}

export const guiDuocTheoPha = (giaiDoan: string) => PHA_GUI.includes(giaiDoan);
export const coTheGui = (n: NgayNghi, giaiDoan: string, homNay: string) =>
  !n.da_bao && n.den >= homNay && n.so_nguoi > 0 && guiDuocTheoPha(giaiDoan);
