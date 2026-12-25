import type { ReactNode } from "react";
/** Thông báo: `ok`, `err` (chữ gỉ đỏ) hoặc `info`. Có `muc` thì tiêu đề đậm nêu việc chính; một mục là câu liền mạch, từ hai mục mới thành danh sách. Chỉ nhận CHỮ đã dịch. */
export default function ThongBao({ loai, tieuDe, muc = [] }: { loai: "ok" | "err" | "info"; tieuDe: ReactNode; muc?: ReactNode[] }) {
  return (
    <div className={`notice notice-${loai}`} role={loai === "err" ? "alert" : "status"}>
      <p className={muc.length > 0 ? "notice-td" : undefined}>{loai === "ok" ? "✓ " : ""}{tieuDe}</p>
      {muc.length === 1 && <p>{muc[0]}</p>}
      {muc.length > 1 && <ul>{muc.map((m, i) => (<li key={i}>{m}</li>))}</ul>}
    </div>
  );
}
