"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** PX21: ghi vị trí chuột trong phần mở đầu vào hai biến CSS (-1 → 1). Các khối sau logo trôi theo, xa gần khác nhau (KhoiHinh.css). */
export default function TheoChuot({ className, nhan, children }: { className: string; nhan: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // BT10: logo chỉ mở ra một lần. Xong thì tắt hẳn hiệu ứng mở (MoDau.css), để không gì bắt nó chạy lại:
  // trên điện thoại, đổi VI / EN làm nhãn câu lạc bộ co lại rồi bật ra lần nữa.
  useEffect(() => {
    const el = ref.current;
    if (!el?.getAnimations) return;
    let bo = false;
    const mo = el.getAnimations({ subtree: true }).filter((a) => (a as CSSAnimation).animationName?.startsWith("md-"));
    void Promise.allSettled(mo.map((a) => a.finished)).then(() => { if (!bo) el.dataset.daMo = ""; });
    return () => { bo = true; };
  }, []);
  useEffect(() => {
    const el = ref.current;
    const vung = el?.closest<HTMLElement>(".hero");
    if (!el || !vung || !matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let khung = 0;
    const dat = (x: number, y: number) => {
      cancelAnimationFrame(khung);
      khung = requestAnimationFrame(() => {
        el.style.setProperty("--mx", x.toFixed(3));
        el.style.setProperty("--my", y.toFixed(3));
      });
    };
    const di = (e: PointerEvent) => {
      const r = vung.getBoundingClientRect();
      dat(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    };
    const roi = () => dat(0, 0);
    vung.addEventListener("pointermove", di, { passive: true });
    vung.addEventListener("pointerleave", roi);
    return () => {
      cancelAnimationFrame(khung);
      vung.removeEventListener("pointermove", di);
      vung.removeEventListener("pointerleave", roi);
    };
  }, []);
  return <div ref={ref} className={className} role="img" aria-label={nhan}>{children}</div>;
}
