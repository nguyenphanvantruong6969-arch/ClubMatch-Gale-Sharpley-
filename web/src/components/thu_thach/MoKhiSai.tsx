"use client";
import type { ReactNode } from "react";

/**
 * GG1: phần gấp nằm TRONG một biểu mẫu mà nút gửi ở ngoài. Ô sai bên trong phần đang đóng thì trình duyệt không chỉ ra được
 * và biểu mẫu im lặng không gửi; `invalid` mở phần gấp trước khi trình duyệt báo lỗi.
 */
export default function MoKhiSai({ ten, children }: { ten: ReactNode; children: ReactNode }) {
  return (
    <details className="hang-gap" data-mo-khi-sai="" onInvalidCapture={(e) => { e.currentTarget.open = true; }}>
      <summary><span>{ten}</span></summary>
      <div className="hang-gap-than">{children}</div>
    </details>
  );
}
