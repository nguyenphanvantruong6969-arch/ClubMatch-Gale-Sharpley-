"use client";

import { usePathname } from "next/navigation";
import { trangCuaDuong } from "./duong";

/**
 * NN1: tên trang bên trong (`/faq`) của địa chỉ hiện tại, giống nhau ở cả hai ngôn ngữ. Suy từ chính địa chỉ chứ không từ ngôn ngữ
 * đang hiện, nên trong lúc chữ mới đang tới, mục đang mở, menu và khung chờ vẫn đứng yên.
 */
export function useTrang(): string {
  return trangCuaDuong(usePathname() ?? "/");
}
