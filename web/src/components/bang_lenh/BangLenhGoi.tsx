"use client";

import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import type { Muc } from "@/lib/bang_lenh/muc";

// Phần nặng chỉ tải ở lần bấm Ctrl/⌘K đầu tiên; trước đó chỉ có bộ nghe phím nhỏ này.
const BangLenh = lazy(() => import("./BangLenh"));

/** Chunk không tải được (mất mạng, bản triển khai cũ): đóng bảng, không làm hỏng cả trang cổng. */
class RanhGioi extends Component<{ onLoi: () => void; children: ReactNode }, { loi: boolean }> {
  state = { loi: false };
  static getDerivedStateFromError() { return { loi: true }; }
  componentDidCatch() { this.props.onLoi(); }
  render() { return this.state.loi ? null : this.props.children; }
}

export default function BangLenhGoi({ muc }: { muc: Muc[] }) {
  const [mo, setMo] = useState(false);
  // Nơi đang có focus lúc mở: trả focus về đó khi đóng (không dựa vào hành vi mặc định của trình duyệt).
  const truoc = useRef<HTMLElement | null>(null);
  const dong = () => {
    setMo(false);
    truoc.current?.focus();
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (mo) {
          // Đóng bằng chính hộp thoại: sự kiện `close` chạy `dong()` và trả focus (trang phía sau hộp thoại modal đang bị vô hiệu).
          const h = document.querySelector<HTMLDialogElement>("dialog.bl");
          if (h?.open) h.close();
          else dong();
        } else {
          truoc.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setMo(true);
        }
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [mo]);
  return mo ? (
    <RanhGioi onLoi={() => setMo(false)}>
      <Suspense fallback={null}>
        <BangLenh muc={muc} onDong={dong} />
      </Suspense>
    </RanhGioi>
  ) : null;
}
