import type { ReactNode } from "react";
import TrangThai from "@/components/ui/TrangThai";
/** Thông báo: `ok`, `err` (chữ gỉ đỏ) hoặc `info` (câu chính đậm, có hình đứng trước). Có `muc` thì tiêu đề đậm nêu việc chính; một mục là câu liền mạch, từ hai mục mới thành danh sách. Chỉ nhận CHỮ đã dịch. */
export default function ThongBao({ loai, tieuDe, muc = [] }: { loai: "ok" | "err" | "info"; tieuDe: ReactNode; muc?: ReactNode[] }) {
  return (
    <div className={`notice notice-${loai}`} role={loai === "err" ? "alert" : "status"}>
      <p className={muc.length > 0 || loai === "info" ? "notice-td" : undefined}>{loai === "ok" ? "✓ " : ""}{loai === "info" ? <TrangThai kieu="tin">{tieuDe}</TrangThai> : tieuDe}</p>
      {muc.length === 1 && <p>{muc[0]}</p>}
      {muc.length > 1 && <ul>{muc.map((m, i) => (<li key={i}>{m}</li>))}</ul>}
    </div>
  );
}
