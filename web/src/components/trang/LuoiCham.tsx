"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

const GIU = 180; // ms: chạm rất nhanh vẫn kịp thấy ô lún xuống
const CHO_CUON = 70; // ms: ngón tay đang vuốt để cuộn thì không tính là chạm

/** PX19: lưới ô phản hồi khi chạm. Chỉ gắn `data-cham` cho ô đang được chạm; toàn bộ chuyển động nằm trong ChamNay.css. `cuon`: dải cuộn ngang, bàn phím vào được. */
export default function LuoiCham({ className, cuon = false, children }: { className: string; cuon?: boolean; children: ReactNode }) {
  const o = useRef<HTMLElement | null>(null);
  const luc = useRef(0);
  const cho = useRef<number | undefined>(undefined);

  const bat = () => {
    if (!o.current) return;
    o.current.dataset.cham = "";
    luc.current = performance.now();
  };
  const tat = () => {
    window.clearTimeout(cho.current);
    if (o.current) delete o.current.dataset.cham;
    o.current = null;
    luc.current = 0;
  };
  const xuong = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    tat();
    o.current = (e.target as Element).closest<HTMLElement>(".o");
    if (e.pointerType === "touch") cho.current = window.setTimeout(bat, CHO_CUON);
    else bat();
  };
  const len = () => {
    if (!o.current) return;
    window.clearTimeout(cho.current);
    if (!luc.current) bat();
    cho.current = window.setTimeout(tat, Math.max(0, GIU - (performance.now() - luc.current)));
  };
  useEffect(() => () => window.clearTimeout(cho.current), []);

  return (
    <ul className={className} tabIndex={cuon ? 0 : undefined} onPointerDown={xuong} onPointerUp={len} onPointerCancel={tat} onPointerLeave={(e) => { if (e.pointerType === "mouse") tat(); }}>
      {children}
    </ul>
  );
}
