"use client";

import type { ComponentProps } from "react";
import { HINH_TRANG } from "@/lib/giao_dien/hinh_trang";
import KhungCho from "./KhungCho";

/** SK1: khung chờ kèm bảng hình rút từ trang thật. Tách khỏi `KhungCho` để trang công khai không phải tải bảng này. */
export default function KhungChoTrang(p: Omit<ComponentProps<typeof KhungCho>, "bang">) {
  return <KhungCho {...p} bang={HINH_TRANG} />;
}
