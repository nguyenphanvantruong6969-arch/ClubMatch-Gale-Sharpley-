"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Ẩn phần con khi đường dẫn hiện tại kết thúc bằng `duoi` (ví dụ dải báo kết quả trên chính trang kết quả). */
export default function AnTrenTrang({ duoi, children }: { duoi: string; children: ReactNode }) {
  const p = usePathname() ?? "";
  return p.replace(/\/+$/, "").endsWith(duoi) ? null : <>{children}</>;
}
