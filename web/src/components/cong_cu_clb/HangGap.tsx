import type { ReactNode } from "react";
/**
 * BN2: một việc ít dùng là một hàng: tên bên trái, tình trạng bên phải, chạm để mở. Các hàng cùng `nhom` chỉ mở một hàng
 * mỗi lúc (thuộc tính `name` của <details>, không cần JavaScript).
 */
export default function HangGap({ nhom, ten, tinhTrang, children }: { nhom: string; ten: ReactNode; tinhTrang?: ReactNode; children: ReactNode }) {
  return (
    <details className="hang-gap" name={nhom}>
      <summary><span>{ten}</span>{tinhTrang ? <span className="hang-gap-tt">{tinhTrang}</span> : null}</summary>
      <div className="hang-gap-than">{children}</div>
    </details>
  );
}
