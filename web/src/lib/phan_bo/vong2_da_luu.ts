/** SV3: danh sách đang chọn (bỏ ô trống, giữ thứ tự nguyện vọng) có khác danh sách máy chủ đang giữ không. */
export function khacDaLuu(chon: readonly unknown[], daLuu: readonly string[]): boolean {
  const c = chon.filter((x): x is string => typeof x === "string" && x !== "");
  return c.length !== daLuu.length || c.some((x, i) => x !== daLuu[i]);
}
