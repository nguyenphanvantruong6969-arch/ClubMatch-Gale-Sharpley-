/**
 * C5: thay Realtime của Supabase bằng hỏi định kỳ (Neon không có Realtime đi qua RLS). Trang tiến độ của admin làm mới
 * số đếm mỗi `chuKy` ms, CHỈ khi tab đang hiện và có mạng; quay lại tab hay có mạng lại thì làm mới ngay một lần.
 * Không mở kết nối nào giữ lâu: mỗi lần là một yêu cầu trang bình thường, vẫn qua RLS bằng token của admin.
 */
export const CHU_KY_TIEN_DO_MS = 15_000;

interface TaiLieu { readonly visibilityState: string; addEventListener(t: string, f: () => void): void; removeEventListener(t: string, f: () => void): void }
interface CuaSo { readonly navigator: { readonly onLine: boolean }; addEventListener(t: string, f: () => void): void; removeEventListener(t: string, f: () => void): void }

export function batDauHoiDinhKy(lam: () => void, chuKy: number, doc: TaiLieu, win: CuaSo): () => void {
  let hen: ReturnType<typeof setInterval> | null = null;
  const duocHoi = () => doc.visibilityState === "visible" && win.navigator.onLine;
  const dung = () => { if (hen) { clearInterval(hen); hen = null; } };
  const chay = () => { if (!hen) hen = setInterval(() => { if (duocHoi()) lam(); }, chuKy); };
  const doi = () => {
    if (duocHoi()) { lam(); chay(); } else dung();
  };
  if (duocHoi()) chay();
  doc.addEventListener("visibilitychange", doi);
  win.addEventListener("online", doi);
  win.addEventListener("offline", doi);
  return () => {
    dung();
    doc.removeEventListener("visibilitychange", doi);
    win.removeEventListener("online", doi);
    win.removeEventListener("offline", doi);
  };
}
