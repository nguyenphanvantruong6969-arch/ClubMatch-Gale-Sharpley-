"use client";
// AV1 (ASVS 14.3.1): đăng xuất ở thẻ khác hay phiên hết hạn thì trang cổng đang mở tự tải lại, nên dữ liệu cũ không nằm trên màn hình.
import { useEffect } from "react";

const GIAN_CACH_MS = 30_000;
/** Kênh giữa các thẻ của cùng trình duyệt: thẻ bấm đăng xuất báo cho các thẻ khác. */
export const KENH_PHIEN = "clubmatch-phien";

export default function CanhPhien() {
  useEffect(() => {
    let lanTruoc = 0;
    const hoi = async () => {
      if (document.visibilityState !== "visible" || Date.now() - lanTruoc < GIAN_CACH_MS) return;
      lanTruoc = Date.now();
      try {
        const r = await fetch("/api/auth/phien", { cache: "no-store" });
        if (r.ok && ((await r.json()) as { phien?: string }).phien === "het") window.location.reload();
      } catch {
        // mất mạng: giữ nguyên trang, lần sau hỏi lại
      }
    };
    // AV1 (ASVS 14.3.1): thẻ khác bấm đăng xuất thì che ngay nội dung đang mở (không đợi máy chủ), rồi hỏi: phiên hết thì
    // tải lại; đăng xuất không thành (phiên còn) thì hiện lại.
    let dong = false;
    const che = (an: boolean) => { document.documentElement.style.visibility = an ? "hidden" : ""; };
    const xet = async (conLai: number): Promise<void> => {
      let phien = "khong_ro";
      try {
        const r = await fetch("/api/auth/phien", { cache: "no-store" });
        if (r.ok) phien = ((await r.json()) as { phien?: string }).phien ?? "khong_ro";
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
    document.addEventListener("visibilitychange", hoi);
    window.addEventListener("focus", hoi);
    window.addEventListener("pageshow", quayLai);
    return () => {
      dong = true;
      kenh?.close();
      document.removeEventListener("visibilitychange", hoi);
      window.removeEventListener("focus", hoi);
      window.removeEventListener("pageshow", quayLai);
    };
  }, []);
  return null;
}
