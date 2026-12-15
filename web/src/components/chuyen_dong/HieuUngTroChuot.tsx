"use client";

import { useEffect, useRef } from "react";
import { lechNamCham, gocNghieng } from "@/lib/chuyen_dong/tro_chuot";

/**
 * UI10 (Magnetic, Tilt): phần tử con nghiêng theo con trỏ (`kieu="nghieng"`) hoặc bị con trỏ hút nhẹ (`kieu="nam-cham"`).
 * Chỉ chuột chính xác và khi cho phép chuyển động; ghi `transform` thẳng trong requestAnimationFrame, không render lại.
 * Bọc bằng `display: contents` nên không đổi bố cục; bàn phím và trình đọc màn hình không bị ảnh hưởng.
 */
export default function HieuUngTroChuot({ kieu, children }: { kieu: "nghieng" | "nam-cham"; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const con = ref.current?.firstElementChild as HTMLElement | null;
    if (!con) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let raf = 0;
    con.style.transition = "transform 300ms cubic-bezier(0.23, 1, 0.32, 1)";
    const di = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = con.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        if (kieu === "nghieng") {
          const g = gocNghieng(x, y);
          con.style.transform = `perspective(900px) rotateX(${g.x}deg) rotateY(${g.y}deg)`;
        } else {
          const d = lechNamCham(x * r.width, y * r.height);
          con.style.transform = `translate(${d.x}px, ${d.y}px)`;
        }
      });
    };
    const roi = () => {
      cancelAnimationFrame(raf);
      con.style.transform = "";
    };
    con.addEventListener("pointermove", di, { passive: true });
    con.addEventListener("pointerleave", roi);
    return () => {
      cancelAnimationFrame(raf);
      con.removeEventListener("pointermove", di);
      con.removeEventListener("pointerleave", roi);
      con.style.transform = "";
      con.style.transition = "";
    };
  }, [kieu]);
  return (
    <span ref={ref} style={{ display: "contents" }}>
      {children}
    </span>
  );
}
