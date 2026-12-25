import type { ReactNode } from "react";
import type { DongDoi } from "@/components/phan_bo/BangDoi";
import type { DoiGoiY } from "./goi_y_chi_tieu";

type Dich = (k: string, v?: Record<string, string | number>) => ReactNode;

/** CT2: các lượt đổi hạng (mã CLB, hướng) -> dòng chữ của bảng. */
export function dongDoi(doi: DoiGoiY[], ten: Map<string, string>, g: Dich): DongDoi[] {
  const clb = (m: string | null) => (m === null ? g("ngoaiDs") : ten.get(m) ?? m);
  return doi.map((d) => ({
    truoc: clb(d.tu), sau: clb(d.den), thayDoi: g(`huong.${d.huong}`, { n: d.nv_sau ?? 0 }), tot: d.huong === "vao" || d.huong === "len", n: d.n,
  }));
}
