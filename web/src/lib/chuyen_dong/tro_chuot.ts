/** UI10: phép tính thuần cho hiệu ứng theo con trỏ (kiểm được không cần trình duyệt). */

/** Góc nghiêng (độ) từ vị trí con trỏ chuẩn hoá trong [-0.5, 0.5]. Kẹp để không bao giờ quá `toiDa`. */
export function gocNghieng(x: number, y: number, toiDa = 6): { x: number; y: number } {
  const kep = (v: number) => Math.max(-0.5, Math.min(0.5, Number.isFinite(v) ? v : 0));
  // Con trỏ ở trên thì mép trên nghiêng ra sau (rotateX dương); bên phải thì mép phải nghiêng ra sau.
  return { x: +(-kep(y) * 2 * toiDa).toFixed(2) || 0, y: +(kep(x) * 2 * toiDa).toFixed(2) || 0 };
}

/** Độ lệch (px) của nút "nam châm": một phần khoảng cách tới tâm, kẹp trong `toiDa` px. */
export function lechNamCham(dx: number, dy: number, he = 0.25, toiDa = 8): { x: number; y: number } {
  const kep = (v: number) => Math.max(-toiDa, Math.min(toiDa, Number.isFinite(v) ? v * he : 0));
  return { x: +kep(dx).toFixed(2), y: +kep(dy).toFixed(2) };
}
