/** NM14: số thứ tự các mốc vừa xong kể từ lần xem trước. `truoc` là null ở lần xem đầu: không có gì mới. */
export function mocMoi(truoc: number | null, nay: number): number[] {
  if (truoc === null || nay <= truoc) return [];
  return Array.from({ length: nay - truoc }, (_, i) => truoc + i);
}
