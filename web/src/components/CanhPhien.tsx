"use client";
// AV1 (ASVS 14.3.1): đăng xuất ở thẻ khác hay phiên hết hạn thì trang cổng đang mở tự tải lại, nên dữ liệu cũ không nằm trên màn hình.
import { useEffect } from "react";

const GIAN_CACH_MS = 30_000;
/** Trang mở lâu hơn mức này mới hỏi lần đầu để biết lúc phiên hết hạn (trang xem nhanh không tốn lời gọi nào). */
const HOI_LAN_DAU_MS = 60_000;
/** `setTimeout` chỉ nhận tới khoảng 24 ngày. */
const HEN_TOI_DA_MS = 2 ** 31 - 1;
/** Kênh giữa các thẻ của cùng trình duyệt: thẻ bấm đăng xuất báo cho các thẻ khác. */
export const KENH_PHIEN = "clubmatch-phien";

export default function CanhPhien() {
  useEffect(() => {
    let lanTruoc = 0;
    let dong = false;
    let hen: ReturnType<typeof setTimeout> | undefined;
    const che = (an: boolean) => { document.documentElement.style.visibility = an ? "hidden" : ""; };
    // AV2 (ASVS 14.3.1): tới giờ hết hạn thì che ngay, kể cả khi mất kết nối, rồi hỏi lại; phiên đã được gia hạn thì hiện lại.
    // Máy chủ trả số mili-giây còn lại, nên đồng hồ của máy sai cũng không che nhầm.
    let quaHan = false;
    const datHen = (conMs: unknown) => {
      if (dong || typeof conMs !== "number") return;
      quaHan = false;
      clearTimeout(hen);
      if (conMs > HEN_TOI_DA_MS) return; // còn quá xa: lần hỏi sau sẽ đặt
      hen = setTimeout(() => { quaHan = true; che(true); void xet(0); }, Math.max(conMs, GIAN_CACH_MS));
    };
    const hoi = async () => {
      if (quaHan) return xet(0);
      if (document.visibilityState !== "visible" || Date.now() - lanTruoc < GIAN_CACH_MS) return;
      lanTruoc = Date.now();
      try {
        const r = await fetch("/api/auth/phien", { cache: "no-store" });
        const d = r.ok ? ((await r.json()) as { phien?: string; conMs?: number | null }) : {};
        if (d.phien === "het") window.location.reload();
        else datHen(d.conMs);
      } catch {
        // mất mạng: giữ nguyên trang, lần sau hỏi lại
      }
    };
    // AV1 (ASVS 14.3.1): thẻ khác bấm đăng xuất thì che ngay nội dung đang mở (không đợi máy chủ), rồi hỏi: phiên hết thì
    // tải lại; đăng xuất không thành (phiên còn) thì hiện lại.
    const xet = async (conLai: number): Promise<void> => {
      let phien = "khong_ro";
      try {
        const r = await fetch("/api/auth/phien", { cache: "no-store" });
        if (r.ok) {
          const d = (await r.json()) as { phien?: string; conMs?: number | null };
          phien = d.phien ?? "khong_ro";
          datHen(d.conMs);
        }
      } catch { /* mất mạng: giữ che */ }
      if (dong) return;
      if (phien === "het") return window.location.reload();
      if (conLai > 0) { setTimeout(() => void xet(conLai - 1), 1_000); return; }
      if (phien === "con") che(false);
    };
    const kenh = typeof BroadcastChannel === "function" ? new BroadcastChannel(KENH_PHIEN) : null;
    if (kenh) kenh.onmessage = () => { che(true); void xet(5); };
    // `pageshow` cũng bắn khi mở trang bình thường; chỉ quan tâm trang lấy lại từ bộ nhớ quay lui.
    const quayLai = (e: PageTransitionEvent) => { if (e.persisted) void hoi(); };
    // Có mạng lại mà trang còn đang bị che: hỏi lại để tải lại hoặc hiện ra.
    const coMang = () => { if (quaHan) void xet(0); };
    const lanDau = setTimeout(() => void hoi(), HOI_LAN_DAU_MS);
    window.addEventListener("online", coMang);
    document.addEventListener("visibilitychange", hoi);
    window.addEventListener("focus", hoi);
    window.addEventListener("pageshow", quayLai);
    return () => {
      dong = true;
      kenh?.close();
      clearTimeout(hen);
      clearTimeout(lanDau);
      window.removeEventListener("online", coMang);
      document.removeEventListener("visibilitychange", hoi);
      window.removeEventListener("focus", hoi);
      window.removeEventListener("pageshow", quayLai);
    };
  }, []);
  return null;
}
