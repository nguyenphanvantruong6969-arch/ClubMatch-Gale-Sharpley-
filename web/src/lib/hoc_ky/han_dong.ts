/** LG1: đọc và ghi hạn đóng đăng ký. Hàm thuần. Giờ Việt Nam cố định +07:00 (không đổi giờ mùa). */
const GIO = 3_600_000;
export const MO_TOI_THIEU_GIO = 120;

/** null = bỏ hạn. `moLuc` = giờ mở cổng nếu biết; không có thì tính từ bây giờ. */
export function hanTuForm(v: string, moLuc: string | null, bay: Date): null | { iso: string } | { loi: "du_lieu_sai" | "han_dong_qua_gan" } {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return { loi: "du_lieu_sai" };
  const d = new Date(`${v}:00+07:00`);
  if (Number.isNaN(d.getTime())) return { loi: "du_lieu_sai" };
  const goc = moLuc ? Date.parse(moLuc) : bay.getTime();
  if (d.getTime() <= bay.getTime() || d.getTime() < goc + MO_TOI_THIEU_GIO * GIO) return { loi: "han_dong_qua_gan" };
  return { iso: d.toISOString() };
}

/** ISO -> giá trị của ô datetime-local theo giờ Việt Nam. */
export const hanRaO = (iso: string | null) => (iso && !Number.isNaN(Date.parse(iso)) ? new Date(Date.parse(iso) + 7 * GIO).toISOString().slice(0, 16) : "");

export const daQuaHan = (iso: string | null, bay: number) => !!iso && Date.parse(iso) <= bay;
