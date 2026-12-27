"use client";

import { usePathname } from "next/navigation";
import { congCua, type Cong } from "./muc_dieu_huong";

/**
 * BT3: cổng đang đứng, đọc từ địa chỉ thật. Không dùng `useTrang()`: trang chính của cổng có trong bảng tên trang nên nó trả `/a/[org]`,
 * mất mã trường.
 */
export function useCong(): Cong | null {
  return congCua(usePathname() ?? "/");
}
