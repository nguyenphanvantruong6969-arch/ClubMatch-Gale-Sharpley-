import type { ReactNode } from "react";

/** Một dữ kiện: nhãn mờ và giá trị. `ca`: chiếm cả hàng (địa chỉ thư, ghi chú). null: ô thiếu, vẫn giữ chỗ để các cột thẳng. */
export type DuKien = { nhan: ReactNode; gia: ReactNode; ca?: boolean } | null;

/** Hộp dữ kiện: mỗi nhóm thông tin cùng loại nằm một cụm, các cụm ngăn bằng đường kẻ mảnh. Dùng chung cho hàng câu lạc bộ và đơn đăng ký trường. */
export default function HopDuKien({ nhom, className }: { nhom: DuKien[][]; className?: string }) {
  return (
    <div className={className ? `hop-dk ${className}` : "hop-dk"}>
      {nhom.map((g, i) => (
        <dl key={i}>
          {g.map((d, k) => (d
            ? <div key={k} className={d.ca ? "dk-ca" : undefined}><dt>{d.nhan}</dt><dd>{d.gia}</dd></div>
            : <div key={k} className="dk-trong" aria-hidden="true" />))}
        </dl>
      ))}
    </div>
  );
}
