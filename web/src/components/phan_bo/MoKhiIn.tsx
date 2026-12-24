"use client";

import { useEffect } from "react";

/** GG1: in ra giấy thì mọi phần gấp trong `vung` được mở (không mất bảng nào), in xong gấp lại như cũ. */
export default function MoKhiIn({ vung }: { vung: string }) {
  useEffect(() => {
    let daMo: HTMLDetailsElement[] = [];
    const mo = () => {
      daMo = [...document.querySelectorAll<HTMLDetailsElement>(`${vung} details:not([open])`)];
      for (const d of daMo) d.open = true;
    };
    const dong = () => { for (const d of daMo) d.open = false; };
    window.addEventListener("beforeprint", mo);
    window.addEventListener("afterprint", dong);
    return () => {
      window.removeEventListener("beforeprint", mo);
      window.removeEventListener("afterprint", dong);
    };
  }, [vung]);
  return null;
}
