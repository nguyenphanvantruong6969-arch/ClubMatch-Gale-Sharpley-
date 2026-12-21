import type { ReactNode } from "react";

export type HuyHieuKieu = "neutral" | "ok" | "draw";

const LOP: Record<HuyHieuKieu, string> = { neutral: "chip", ok: "chip chip-ok", draw: "chip chip-selective" };

/** Nhãn nhỏ. Màu không là cách duy nhất truyền ý: luôn kèm chữ (DESIGN.md). `draw` (vàng) chỉ cho số bốc thăm. */
export default function Badge({ kieu = "neutral", children }: { kieu?: HuyHieuKieu; children: ReactNode }) {
  return <span className={LOP[kieu]}>{children}</span>;
}
