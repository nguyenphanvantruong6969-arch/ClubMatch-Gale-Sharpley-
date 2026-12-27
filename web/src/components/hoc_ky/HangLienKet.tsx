import type { ReactNode } from "react";
import HinhDi from "@/components/ui/HinhDi";
import type { TenHinh } from "@/lib/giao_dien/hinh_di";

/**
 * GG1: một nơi để đi tới là một hàng liên kết (tên bên trái, tình trạng ngắn bên phải), cùng cột với `HangGap`.
 * Dùng trong `.hang-gap-ds`. BT2: `hinh` là hình của nơi đó, đứng trước tên.
 * BT3: `coThanhBen` = nơi này đã có trên thanh bên, nên màn rộng không lặp lại.
 */
export default function HangLienKet({ href, ten, tinhTrang, hinh, coThanhBen }: { href: string; ten: ReactNode; tinhTrang?: ReactNode; hinh?: TenHinh; coThanhBen?: boolean }) {
  return (
    <a className={coThanhBen ? "hang-lk co-thanh-ben" : "hang-lk"} href={href}>
      <span className={hinh ? "co-hinh-di" : undefined}>{hinh && <HinhDi ten={hinh} />}{ten}</span>{tinhTrang ? <span className="hang-gap-tt">{tinhTrang}</span> : null}
    </a>
  );
}
