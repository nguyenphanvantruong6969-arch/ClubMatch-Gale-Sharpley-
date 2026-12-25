"use client";

import type { ReactNode } from "react";
/** Nút in trang (danh sách học sinh chưa nộp). */
export default function NutIn({ nhan }: { nhan: ReactNode }) {
  return (
    <button type="button" className="btn btn-secondary no-print" onClick={() => window.print()}>
      {nhan}
    </button>
  );
}
