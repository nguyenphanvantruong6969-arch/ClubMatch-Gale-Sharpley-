"use client";
// AV1 (ASVS 14.3.1): đăng xuất ở thẻ khác hay phiên hết hạn thì trang cổng đang mở tự tải lại, nên dữ liệu cũ không nằm trên màn hình.
import { useEffect } from "react";

const GIAN_CACH_MS = 30_000;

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
    // `pageshow` cũng bắn khi mở trang bình thường; chỉ quan tâm trang lấy lại từ bộ nhớ quay lui.
    const quayLai = (e: PageTransitionEvent) => { if (e.persisted) void hoi(); };
    document.addEventListener("visibilitychange", hoi);
    window.addEventListener("focus", hoi);
    window.addEventListener("pageshow", quayLai);
    return () => {
      document.removeEventListener("visibilitychange", hoi);
      window.removeEventListener("focus", hoi);
      window.removeEventListener("pageshow", quayLai);
    };
  }, []);
  return null;
}
