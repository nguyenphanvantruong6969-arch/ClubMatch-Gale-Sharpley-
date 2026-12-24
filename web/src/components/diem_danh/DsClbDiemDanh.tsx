import LienKet from "@/components/LienKet";
import { getTranslations } from "next-intl/server";
import type { ClbDiemDanh } from "@/lib/phan_bo/diem_danh";

/** D6: các CLB người dùng được điểm danh, mỗi dòng mở trang điểm danh của CLB đó. */
export default async function DsClbDiemDanh({ locale, clb, href, hoSo }: {
  locale: string; clb: ClbDiemDanh[]; href: (id: string) => string;
  /** QL2: liên kết hồ sơ CLB (trang giáo viên). */
  hoSo?: { href: (id: string) => string; nhan: string; nhanDayDu: (ten: string) => string };
}) {
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  if (clb.length === 0) return <p>{t("khongCoClb")}</p>;
  return (
    <div className="table-wrap bang-du">
      <table className="progress-table">
        <thead>
          <tr>
            <th scope="col">{t("cot.clb")}</th>
            <th scope="col" className="cot-so">{t("cot.soEm")}</th>
            <th scope="col" className="cot-so">{t("cot.soBuoi")}</th>
            <th scope="col" className="cot-so">{t("cot.canXem")}</th>
            {hoSo && <th scope="col">{t("cot.hoSo")}</th>}
          </tr>
        </thead>
        <tbody>
          {clb.map((c) => (
            <tr key={c.id}>
              <th scope="row"><LienKet className="cham" href={href(c.id)}>{c.name}</LienKet></th>
              <td className="cot-so">{c.so_em}</td>
              <td className="cot-so">{c.so_buoi}</td>
              <td className="cot-so">{c.can_xem > 0 ? <span className="chip chip-can">{c.can_xem}</span> : 0}</td>
              {hoSo && <td><LienKet className="cham" href={hoSo.href(c.id)} aria-label={hoSo.nhanDayDu(c.name)}>{hoSo.nhan}</LienKet></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
