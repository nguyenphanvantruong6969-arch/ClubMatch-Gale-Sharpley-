import type { ReactNode } from "react";

/** Bảng đổi câu lạc bộ, đã gộp và đã dịch: không có tên hay mã học sinh. Dùng ở máy chủ (từng bước) và trình duyệt (tự thử). */
export interface DongDoi { truoc: ReactNode; sau: ReactNode; thayDoi: ReactNode; tot: boolean; n: number }
export interface CotDoi { truoc: ReactNode; sau: ReactNode; thayDoi: ReactNode; so: ReactNode }

export default function BangDoi({ dong, cot, ten }: { dong: DongDoi[]; cot: CotDoi; ten: string }) {
  return (
    <div className="table-wrap" tabIndex={0}>
      <table>
        <caption className="visually-hidden">{ten}</caption>
        <thead><tr><th scope="col">{cot.truoc}</th><th scope="col">{cot.sau}</th><th scope="col">{cot.thayDoi}</th><th scope="col" className="gy-so">{cot.so}</th></tr></thead>
        <tbody>
          {dong.map((d, i) => (
            <tr key={i}><td>{d.truoc}</td><td>{d.sau}</td><td className={d.tot ? "gy-tang" : "gy-giam"}>{d.thayDoi}</td><td className="gy-so">{d.n}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
