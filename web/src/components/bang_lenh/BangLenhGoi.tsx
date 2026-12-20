"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import type { Muc } from "@/lib/bang_lenh/muc";

// Phần nặng chỉ tải ở lần bấm Ctrl/⌘K đầu tiên; trước đó chỉ có bộ nghe phím nhỏ này.
const BangLenh = lazy(() => import("./BangLenh"));

export default function BangLenhGoi({ muc }: { muc: Muc[] }) {
  const [mo, setMo] = useState(false);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMo((x) => !x);
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  return mo ? <Suspense fallback={null}><BangLenh muc={muc} onDong={() => setMo(false)} /></Suspense> : null;
}
