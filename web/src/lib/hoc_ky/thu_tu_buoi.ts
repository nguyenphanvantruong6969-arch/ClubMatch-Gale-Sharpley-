/**
 * Buổi sinh hoạt xếp theo thứ trong tuần (Truong, 2026-12-27), không theo vần: xếp vần thì «Thứ Ba» đứng trước «Thứ Hai».
 * Ưu tiên cột `weekday` (1 = thứ Hai … 7 = Chủ nhật); trường chưa nhập thì đoán từ tên buổi; không đoán được thì đứng cuối, theo tên.
 */
type CoThu = { label: string; weekday?: number | null };

const TEN_THU: Array<[RegExp, number]> = [
  [/thứ\s*(hai|2)(?![\p{L}\d])|^mon/u, 1], [/thứ\s*(ba|3)(?![\p{L}\d])|^tue/u, 2], [/thứ\s*(tư|4)(?![\p{L}\d])|^wed/u, 3],
  [/thứ\s*(năm|5)(?![\p{L}\d])|^thu(?!\p{L}*\s*\d)/u, 4], [/thứ\s*(sáu|6)(?![\p{L}\d])|^fri/u, 5], [/thứ\s*(bảy|7)(?![\p{L}\d])|^sat/u, 6], [/chủ\s*nhật|^sun/u, 7],
];

export function thuCua(b: CoThu): number {
  if (b.weekday) return b.weekday;
  const ten = b.label.trim().toLowerCase().normalize("NFC");
  return TEN_THU.find(([mau]) => mau.test(ten))?.[1] ?? 8;
}

export const soThu = (a: CoThu, b: CoThu): number => thuCua(a) - thuCua(b) || a.label.localeCompare(b.label, "vi");

export const xepTheoThu = <T extends CoThu>(ds: T[]): T[] => [...ds].sort(soThu);
