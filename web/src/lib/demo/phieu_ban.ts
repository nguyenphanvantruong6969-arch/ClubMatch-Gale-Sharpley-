/** PX13: phiếu người xem vừa nộp ở demo đầu, để hình cả trường có thêm chấm "Bạn". Chỉ nằm trong bộ nhớ của trang, không lưu, không gửi đi. */
export type PhieuBan = { club: string; score: number | null }[];
let phieu: PhieuBan | null = null;
const nghe = new Set<() => void>();
export const docPhieu = () => phieu;
export const nopPhieuBan = (p: PhieuBan) => { phieu = p; nghe.forEach((f) => f()); };
export const theoPhieu = (f: () => void) => { nghe.add(f); return () => { nghe.delete(f); }; };
