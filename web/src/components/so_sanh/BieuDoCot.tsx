/**
 * BS4: một biểu đồ nhỏ (small multiple) cho MỘT chỉ số qua các học kỳ. Thanh ngang bằng HTML, không thư viện.
 * Cùng trục 0..max trong một biểu đồ; giá trị viết ngay cạnh thanh (không cần rê chuột); bảng số liệu nằm cạnh trang.
 * Chữ là chữ HTML cỡ nhãn, nên không có chữ nào dưới 15 px (DESIGN.md luật 9) và đổi theo chế độ tối.
 * Thanh mô phỏng gạch chéo, không chỉ đổi màu.
 */
import type { ReactNode } from "react";

export type CotVe = { nhan: ReactNode; v: number | null; moPhong: boolean };

export default function BieuDoCot({ ten, cot, max, dinhDang, khongDu }: {
  ten: ReactNode; cot: CotVe[]; max: number; dinhDang: (v: number) => string; khongDu: ReactNode;
}) {
  const gioiHan = max > 0 ? max : 1;
  return (
    <figure className="bs4-ve">
      <figcaption>{ten}</figcaption>
      <ul>
        {cot.map((c, i) => {
          const phan = c.v === null ? 0 : Math.max(1, Math.round((Math.min(c.v, gioiHan) / gioiHan) * 100));
          return (
            <li key={i}>
              <span className="bs4-nhan">{c.nhan}</span>
              <span className="seat-bar" aria-hidden="true">
                {c.v !== null && <span className={c.moPhong ? "seat-fill bs4-mo-phong" : "seat-fill"} style={{ width: `${phan}%` }} />}
              </span>
              <span className="bs4-so">{c.v === null ? khongDu : dinhDang(c.v)}</span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
