"use client";

import { useEffect, useRef } from "react";

/**
 * UI10 (Spotlight): quầng sáng theo con trỏ trong phần tử cha. Chỉ chuột / bút chính xác và khi cho phép chuyển động;
 * cập nhật biến CSS trong requestAnimationFrame, không render lại React. Thuần trang trí (`aria-hidden`).
 */
export default function Spotlight() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const cha = el?.parentElement;
    if (!el || !cha) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let raf = 0;
    const di = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = cha.getBoundingClientRect();
        el.style.setProperty("--sl-x", `${e.clientX - r.left}px`);
        el.style.setProperty("--sl-y", `${e.clientY - r.top}px`);
        el.style.setProperty("--sl-o", "1");
      });
    };
    const roi = () => el.style.setProperty("--sl-o", "0");
    cha.addEventListener("pointermove", di, { passive: true });
    cha.addEventListener("pointerleave", roi);
    return () => {
      cancelAnimationFrame(raf);
      cha.removeEventListener("pointermove", di);
      cha.removeEventListener("pointerleave", roi);
    };
  }, []);
  return <div ref={ref} className="spotlight" aria-hidden="true" />;
}
