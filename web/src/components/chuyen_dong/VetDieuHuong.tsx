"use client";

import { useEffect, useRef } from "react";

/**
 * UI10 (AnimatedBackground): một vệt nền trượt theo mục điều hướng đang rê chuột. Đặt bên trong `<nav class="nav-inline">`;
 * chỉ ghi biến CSS lên chính nó. Thuần trang trí; ẩn trên màn cảm ứng và khi giảm chuyển động (motion.css).
 */
export default function VetDieuHuong() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const vet = ref.current;
    const nav = vet?.parentElement;
    if (!vet || !nav) return;
    const toi = (e: PointerEvent) => {
      const a = (e.target as HTMLElement).closest?.(".nav-link") as HTMLElement | null;
      if (!a || !nav.contains(a)) return;
      vet.style.setProperty("--nh-x", `${a.offsetLeft}px`);
      vet.style.setProperty("--nh-w", `${a.offsetWidth}px`);
      vet.style.setProperty("--nh-o", "1");
    };
    const roi = () => vet.style.setProperty("--nh-o", "0");
    nav.addEventListener("pointerover", toi);
    nav.addEventListener("pointerleave", roi);
    return () => {
      nav.removeEventListener("pointerover", toi);
      nav.removeEventListener("pointerleave", roi);
    };
  }, []);
  return <span ref={ref} className="nav-hover" aria-hidden="true" />;
}
