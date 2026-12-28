import type { ReactNode } from "react";
import { HINH_TRANG_THAI } from "@/lib/giao_dien/hinh_di";

/** Một dòng trạng thái: hình đặc và chữ. `canh`: dấu chấm than, việc còn thiếu cần làm; `dat`: dấu tích, đã xong. Màu do khung bao quanh (`.notice-canh`, `.notice-ok`) quyết định. */
export default function TrangThai({ kieu, children }: { kieu: keyof typeof HINH_TRANG_THAI; children: ReactNode }) {
  return (
    <span className="tt-dong">
      <svg viewBox="0 0 256 256" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d={HINH_TRANG_THAI[kieu]} /></svg>
      <span>{children}</span>
    </span>
  );
}
