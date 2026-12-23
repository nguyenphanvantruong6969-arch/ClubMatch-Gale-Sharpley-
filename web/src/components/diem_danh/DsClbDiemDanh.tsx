import { getTranslations } from "next-intl/server";
import type { ClbDiemDanh } from "@/lib/phan_bo/diem_danh";

/** D6: các CLB người dùng được điểm danh, mỗi dòng mở trang điểm danh của CLB đó. */
export default async function DsClbDiemDanh({ locale, clb, href, hoSo }: {
  locale: string; clb: ClbDiemDanh[]; href: (id: string) => string;
  /** QL2: liên kết hồ sơ CLB (trang giáo viên). */
  hoSo?: { href: (id: string) => string; nhan: string };
}) {
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  if (clb.length === 0) return <p>{t("khongCoClb")}</p>;
  return (
    <div className="table-wrap">
      <table className="progress-table">
        <thead>
          <tr>
            <th scope="col">{t("cot.clb")}</th>
            <th scope="col">{t("cot.soEm")}</th>
            <th scope="col">{t("cot.soBuoi")}</th>
            <th scope="col">{t("cot.canXem")}</th>
          </tr>
        </thead>
        <tbody>
          {clb.map((c) => (
            <tr key={c.id}>
              <th scope="row">
                <a href={href(c.id)}>{c.name}</a>
                {hoSo && <> · <a href={hoSo.href(c.id)}>{hoSo.nhan}</a></>}
              </th>
              <td>{c.so_em}</td>
              <td>{c.so_buoi}</td>
              <td>{c.can_xem > 0 ? <span className="chip chip-selective">{c.can_xem}</span> : 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
