"use client";

import VachTab from "@/components/VachTab";
import { useLocale } from "next-intl";
import { useTranslations } from "@/i18n/dich";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { useCong } from "@/lib/portal/dung_cong";
import { nhomQuanTri } from "@/lib/portal/muc_dieu_huong";
import ChuCoDinh from "./ChuCoDinh";
import { LienKetThuong as Link } from "./LienKetYDinh";
import HinhDi from "./ui/HinhDi";

/** BT3: các mục của cổng quản trị, nhóm có tên, dùng chung cho thanh bên (màn rộng) và menu (điện thoại). */
export default function MucQuanTri({ passkey }: { passkey: boolean }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const cong = useCong();
  if (!cong) return null;
  return (
    <nav className="muc-qt" aria-label={t("qtNhan")}>
      {nhomQuanTri(cong, passkey).map((n, i) => (
        <div key={n.ten ?? i} className="muc-nhom">
          {n.ten && <p className="muc-ten"><ChuCoDinh khoa={n.ten} /></p>}
          {n.muc.map((m) => (
            <Link key={m.khoa} href={hrefCong(locale, m.duong)} className="nav-muc" title={t(m.khoa as never)} aria-current={m.dang ?? undefined}>
              <HinhDi ten={m.hinh} dam={!!m.dang} />
              <ChuCoDinh khoa={m.khoa} />
            </Link>
          ))}
        </div>
      ))}
      <VachTab doc />
    </nav>
  );
}
