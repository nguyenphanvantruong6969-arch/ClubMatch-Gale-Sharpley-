import type { ReactNode } from "react";
import HinhDi from "@/components/ui/HinhDi";
import type { TenHinh } from "@/lib/giao_dien/hinh_di";
/**
 * BN2: một việc ít dùng là một hàng: tên bên trái, tình trạng bên phải, chạm để mở. Các hàng cùng `nhom` chỉ mở một hàng
 * mỗi lúc (thuộc tính `name` của <details>, không cần JavaScript).
 */
export default function HangGap({ nhom, ten, tinhTrang, mo, hinh, children }: {
  /** Vừa làm việc ở hàng này thì hàng mở sẵn. */
  mo?: boolean;
  /** NM4: cần khi các hàng cùng danh sách có hình, để chữ mọi hàng thẳng một mép. */
  hinh?: TenHinh; nhom: string; ten: ReactNode; tinhTrang?: ReactNode; children: ReactNode }) {
  return (
    <details className="hang-gap" name={nhom} open={mo || undefined}>
      <summary><span className={hinh ? "co-hinh-di" : undefined}>{hinh && <HinhDi ten={hinh} />}{ten}</span>{tinhTrang ? <span className="hang-gap-tt">{tinhTrang}</span> : null}</summary>
      <div className="hang-gap-than">{children}</div>
    </details>
  );
}
