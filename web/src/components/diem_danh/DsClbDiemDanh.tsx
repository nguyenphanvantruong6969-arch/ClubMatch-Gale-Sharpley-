import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import type { ClbDiemDanh } from "@/lib/phan_bo/diem_danh";

/** D6: các CLB người dùng được điểm danh, mỗi hàng mở trang điểm danh của CLB đó. NH4: hàng kẻ mảnh, không bảng, nên không bị cắt trên điện thoại. */
export default async function DsClbDiemDanh({ locale, clb, href, hoSo }: {
  locale: string; clb: ClbDiemDanh[]; href: (id: string) => string;
  /** QL2: liên kết hồ sơ CLB (trang giáo viên). */
  hoSo?: { href: (id: string) => string; nhan: React.ReactNode; nhanDayDu: (ten: string) => string };
}) {
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  if (clb.length === 0) return <p>{t.giu("khongCoClb")}</p>;
  return (
    <ul className="list-rows dd-clb">
      {clb.map((c) => (
        <li key={c.id} className="list-row">
          <span>
            <strong><LienKet className="cham" href={href(c.id)}>{c.name}</LienKet></strong>
            <span className="ten-phu gv-so">
              <span>{t.giu("hang.so", { em: c.so_em, buoi: c.so_buoi })}</span>
              {c.can_xem > 0 && <span className="gv-can">{t.giu("hang.canXem", { n: c.can_xem })}</span>}
            </span>
          </span>
          {hoSo && <LienKet className="link-btn" href={hoSo.href(c.id)} aria-label={hoSo.nhanDayDu(c.name)}>{hoSo.nhan}</LienKet>}
        </li>
      ))}
    </ul>
  );
}
