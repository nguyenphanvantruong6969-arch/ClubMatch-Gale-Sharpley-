import type { ReactNode } from "react";
import MocTienDo from "@/components/ui/MocTienDo";

export interface Moc {
  ma: string;
  ten: ReactNode;
  trangThai: "done" | "current" | "todo" | "miss";
  /** Chữ cho trình đọc màn hình (đã xong, đang ở đây); mắt nhìn đã có hình. */
  nhan?: ReactNode;
  /** Một câu ngắn chỉ việc tiếp theo, hiện ngay dưới tên mốc. */
  phu?: ReactNode;
}

/** NH6: tiến độ là một đường thẳng các mốc, dùng chung cho mọi vai. */
export default function TienTrinh({ moc, lop, ten }: { moc: Moc[]; lop?: string; ten?: string }) {
  return (
    <ol className={["phase-bar", lop].filter(Boolean).join(" ")} aria-label={ten}>
      {moc.map((m) => (
        <li key={m.ma} className="phase-step" data-state={m.trangThai} aria-current={m.trangThai === "current" ? "step" : undefined}>
          <MocTienDo />
          <span>{m.ten}</span>
          {m.nhan && <span className="phase-tag">{m.nhan}</span>}
          {m.phu && <span className="phase-phu">{m.phu}</span>}
        </li>
      ))}
    </ol>
  );
}
