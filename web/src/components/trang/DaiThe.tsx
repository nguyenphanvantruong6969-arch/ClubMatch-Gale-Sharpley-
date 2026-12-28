"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import LuoiCham from "@/components/trang/LuoiCham";
import "./DaiThe.css";

/** VL3 (Truong, 2026-12-28): dải thẻ trượt ngang. Cuộn là của trình duyệt (vuốt, bàn phím, không cần JS); hai nút trượt đúng một thẻ. Không tự chạy, không quay vòng. */
export default function DaiThe({ truoc, sau, children }: { truoc: string; sau: string; children: ReactNode }) {
  const khung = useRef<HTMLDivElement>(null);
  const [o, setO] = useState({ dau: true, cuoi: false });
  const dai = () => khung.current?.querySelector<HTMLElement>(".dt-dai");

  useEffect(() => {
    const d = dai();
    if (!d) return;
    const xem = () => {
      const dau = d.scrollLeft <= 2, cuoi = d.scrollLeft >= d.scrollWidth - d.clientWidth - 2;
      setO((c) => (c.dau === dau && c.cuoi === cuoi ? c : { dau, cuoi }));
    };
    xem();
    d.addEventListener("scroll", xem, { passive: true });
    const co = new ResizeObserver(xem);
    co.observe(d);
    return () => { d.removeEventListener("scroll", xem); co.disconnect(); };
  }, []);

  const truot = (huong: 1 | -1) => {
    const d = dai();
    const [a, b] = d ? [...d.children] as HTMLElement[] : [];
    if (d && b) d.scrollBy({ left: huong * (b.offsetLeft - a.offsetLeft) });
  };
  return (
    <div className="dt" ref={khung}>
      <div className="dt-khung">
        <LuoiCham className="dt-dai" cuon>{children}</LuoiCham>
        <span className="dt-mo" data-ben="truoc" data-het={o.dau} aria-hidden="true" />
        <span className="dt-mo" data-ben="sau" data-het={o.cuoi} aria-hidden="true" />
      </div>
      <div className="dt-nut">
        {([[-1, truoc, o.dau, "M12.5 4.5L7 10l5.5 5.5"], [1, sau, o.cuoi, "M7.5 4.5L13 10l-5.5 5.5"]] as const).map(([h, nhan, het, ve]) => (
          // aria-disabled thay cho disabled: đang bấm mà hết thẻ thì bàn phím không mất chỗ đứng.
          <button key={h} type="button" className="icon-btn" aria-label={nhan} aria-disabled={het} onClick={() => { if (!het) truot(h); }}>
            <svg width="28" height="28" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d={ve} fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
        ))}
      </div>
    </div>
  );
}
