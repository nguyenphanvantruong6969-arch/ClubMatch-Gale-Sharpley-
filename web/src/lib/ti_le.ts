/**
 * AU1: một cách tính tỉ lệ cho mọi thanh tiến độ. `rong` là bề rộng thanh (số đúng); `pt` là phần trăm làm tròn xuống, nên còn
 * thiếu một người thì chưa thành 100%; `chu` là chữ hiện cạnh thanh, có người mà chưa tới 1% thì ghi "<1%" chứ không ghi 0%.
 */
export function tiLe(a: number, tong: number): { rong: number; pt: number; chu: string } {
  const rong = tong > 0 ? Math.min(100, (a * 100) / tong) : 0;
  const pt = Math.floor(rong);
  return { rong, pt, chu: a > 0 && tong > 0 && pt === 0 ? "<1%" : `${pt}%` };
}
