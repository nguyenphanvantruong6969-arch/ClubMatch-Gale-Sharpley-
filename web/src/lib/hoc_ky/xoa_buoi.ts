/** Lời hỏi trước khi xóa một buổi: xóa buổi kéo theo các câu lạc bộ của buổi đó (khóa ngoại on delete cascade). */
export type NhanXoaBuoi = { xoaBuoiHoi: string; xoaBuoiHoiCoClb: string };

export function cauHoiXoaBuoi(nhan: NhanXoaBuoi, ten: string, soClb: number): string {
  const mau = soClb > 0 ? nhan.xoaBuoiHoiCoClb : nhan.xoaBuoiHoi;
  return mau.replace("{ten}", ten).replace("{soClb}", String(soClb));
}
