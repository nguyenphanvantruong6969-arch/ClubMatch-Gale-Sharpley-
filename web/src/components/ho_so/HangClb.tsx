import LienKet from "@/components/LienKet";
import type { ReactNode } from "react";

/** Một hàng sổ của QL1 / QL2: tên và dữ kiện ở đầu hàng, tỉ lệ có mặt ở cuối hàng. Ngăn bằng đường kẻ mảnh, không đóng hộp. */
export default function HangClb({ ten, href, phu, tiLe, nhanTiLe, trong, children }: {
  ten: string; href?: string; /** Bốn ô theo thứ tự cố định; ô thiếu giữ chỗ để các cột luôn thẳng. */
  phu: [string | null, string | null, string | null, string | null];
  /** null: chưa có số liệu, hiện `trong` thay vì 0 %. */
  tiLe: number | null; nhanTiLe: ReactNode; trong: ReactNode; children?: ReactNode;
}) {
  return (
    <li className="hang">
      <h3 className="hang-ten">{href ? <LienKet className="cham" href={href}>{ten}</LienKet> : ten}</h3>
      <p className="hang-phu hang-cot num">{phu.map((x, i) => <span key={i}>{x} </span>)}</p>
      <p className="hang-so num">{tiLe === null ? <span>{trong}</span> : <><strong>{tiLe}%</strong> <span>{nhanTiLe}</span></>}</p>
      {children && <div className="hang-them">{children}</div>}
    </li>
  );
}
