"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { Muc } from "@/lib/bang_lenh/muc";

// Phần nặng chỉ tải ở lần bấm Ctrl/⌘K đầu tiên; trước đó chỉ có bộ nghe phím nhỏ này.
const BangLenh = lazy(() => import("./BangLenh"));

export default function BangLenhGoi({ muc }: { muc: Muc[] }) {
  const [mo, setMo] = useState(false);
  // Nơi đang có focus lúc mở: trả focus về đó khi đóng (không dựa vào hành vi mặc định của trình duyệt).
  const truoc = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (mo) {
          setMo(false);
          truoc.current?.focus();
        } else {
          truoc.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setMo(true);
        }
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [mo]);
  const dong = () => {
    setMo(false);
    truoc.current?.focus();
  };
  return mo ? <Suspense fallback={null}><BangLenh muc={muc} onDong={dong} /></Suspense> : null;
}
