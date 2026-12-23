"use client";

import type { CSSProperties, PointerEvent, ReactNode } from "react";
import "./KhoiHinh.css";

/** Tám hình cơ bản trên ô 100 x 100. */
const HINH: Record<string, ReactNode> = {
  quat: <path d="M0 0H100A100 100 0 0 1 0 100Z" />,
  vom: <path d="M0 0H100A50 50 0 0 1 0 0ZM0 50H100A50 50 0 0 1 0 50Z" />,
  tron: <circle cx="50" cy="50" r="34" />,
  gac: <path d="M0 0L100 100H0Z" />,
  cham: <path d="M14 28a14 14 0 1 0 28 0a14 14 0 1 0-28 0M58 28a14 14 0 1 0 28 0a14 14 0 1 0-28 0M14 72a14 14 0 1 0 28 0a14 14 0 1 0-28 0M58 72a14 14 0 1 0 28 0a14 14 0 1 0-28 0" />,
  cung: <path fillRule="evenodd" d="M0 0H100A100 100 0 0 1 0 100ZM0 0V50A50 50 0 0 0 50 0Z" />,
  vach: <path d="M0 0H20V100H0ZM40 0H60V100H40ZM80 0H100V100H80Z" />,
  la: <path d="M0 0H50A50 50 0 0 1 100 50V100H50A50 50 0 0 1 0 50Z" />,
};
/** [hình, cặp màu]. Hai ô cạnh nhau không trùng hình, không trùng màu nền. */
const DAI = [
  ["quat", "a"], ["cham", "b"], ["la", "c"], ["vom", "d"], ["tron", "b"], ["gac", "a"],
  ["cung", "d"], ["vach", "c"], ["quat", "b"], ["la", "a"], ["cham", "d"], ["vom", "c"],
] as const;

/** Mỗi lần rê chuột tới hoặc chạm, ô xoay thêm một góc vuông. */
function xoay(e: PointerEvent<HTMLElement>) {
  if (e.type === "pointerenter" && e.pointerType !== "mouse") return;
  const o = e.currentTarget;
  const lan = Number(o.dataset.lan ?? 0) + 1;
  o.dataset.lan = String(lan);
  o.style.setProperty("--quay", `${lan * 90}deg`);
}

/** PX21: dải gạch hình học ngăn phần lợi ích với phần lối vào. Trang trí, trình đọc màn hình bỏ qua. */
export default function DaiHinh() {
  return (
    <div className="dai-hinh" aria-hidden="true">
      {DAI.map(([h, m], i) => (
        <span key={i} data-mau={m} style={{ "--i": i } as CSSProperties} onPointerEnter={xoay} onPointerDown={xoay}>
          <svg viewBox="0 0 100 100" focusable="false"><g>{HINH[h]}</g></svg>
        </span>
      ))}
    </div>
  );
}
