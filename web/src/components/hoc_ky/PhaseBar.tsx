import type { ReactNode } from "react";
import TienTrinh from "@/components/ui/TienTrinh";
import { GIAI_DOAN, type GiaiDoan } from "@/lib/hoc_ky/giai_doan";

/** Mười giai đoạn trên một đường: đã qua / hiện tại / chưa tới. Trạng thái có hình và CHỮ cho trình đọc màn hình, không chỉ màu. */
export default function PhaseBar({ hienTai, nhan, nhanHienTai, nhanDaQua }: {
  hienTai: GiaiDoan; nhan: Record<GiaiDoan, ReactNode>; nhanHienTai: ReactNode; nhanDaQua: ReactNode;
}) {
  const i0 = GIAI_DOAN.indexOf(hienTai);
  return (
    <TienTrinh moc={GIAI_DOAN.map((g, i) => ({
      ma: g,
      ten: nhan[g],
      trangThai: i < i0 ? "done" : i === i0 ? "current" : "todo",
      nhan: i < i0 ? nhanDaQua : i === i0 ? nhanHienTai : undefined,
    }))} />
  );
}
