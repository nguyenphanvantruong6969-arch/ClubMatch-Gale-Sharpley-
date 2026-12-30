/** NH6: năm chặng của một học kỳ, gộp từ mười giai đoạn, cho học sinh và giáo viên. Thuần, không đụng cơ sở dữ liệu. */
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";

export const CHANG = ["chuanBi", "dangKy", "xepCho", "ketQua", "sinhHoat"] as const;
export type Chang = (typeof CHANG)[number];

const CUA: Record<GiaiDoan, number> = {
  SETUP: 0, PRECHECK: 0, OPEN: 1, CLOSED: 2, DEMAND_REVIEW: 2, ALLOCATED: 2, PUBLISHED: 3, APPEAL: 3, MONITORING: 4, ARCHIVED: 5,
};

export function changCua(phase: GiaiDoan): { ma: Chang; trangThai: "done" | "current" | "todo" }[] {
  const i0 = CUA[phase];
  return CHANG.map((ma, i) => ({ ma, trangThai: i < i0 ? "done" : i === i0 ? "current" : "todo" }));
}
