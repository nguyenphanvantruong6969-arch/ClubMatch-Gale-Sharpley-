import type { ReactNode } from "react";
import { GIAI_DOAN, type GiaiDoan } from "@/lib/hoc_ky/giai_doan";

/** Mười giai đoạn: đã qua / hiện tại / chưa tới. Trạng thái có CHỮ ("Hiện tại", "Đã qua"), không chỉ màu. */
export default function PhaseBar({ hienTai, nhan, nhanHienTai, nhanDaQua }: {
  hienTai: GiaiDoan; nhan: Record<GiaiDoan, ReactNode>; nhanHienTai: ReactNode; nhanDaQua: ReactNode;
}) {
  const i0 = GIAI_DOAN.indexOf(hienTai);
  return (
    <ol className="phase-bar">
      {GIAI_DOAN.map((g, i) => {
        const state = i < i0 ? "done" : i === i0 ? "current" : "todo";
        return (
          <li key={g} className="phase-step" data-state={state} aria-current={state === "current" ? "step" : undefined}>
            <span>{nhan[g]}</span>
            {state !== "todo" && <span className="phase-tag">{state === "current" ? nhanHienTai : nhanDaQua}</span>}
          </li>
        );
      })}
    </ol>
  );
}
