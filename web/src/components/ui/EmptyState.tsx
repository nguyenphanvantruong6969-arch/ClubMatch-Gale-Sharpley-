import type { ReactNode } from "react";

/** Trạng thái rỗng: nói rõ vì sao trống và việc tiếp theo (nếu có). Không dùng cho lỗi. */
export default function EmptyState({ tieuDe, moTa, hanhDong }: { tieuDe: ReactNode; moTa?: ReactNode; hanhDong?: ReactNode }) {
  return (
    <section className="empty-state">
      <h2 className="empty-title">{tieuDe}</h2>
      {moTa ? <p className="muted">{moTa}</p> : null}
      {hanhDong ? <div className="empty-action">{hanhDong}</div> : null}
    </section>
  );
}
