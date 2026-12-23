import { getTranslations } from "next-intl/server";
import type { Rest } from "@/lib/db/rest";
import { docViecBan } from "@/lib/phan_bo/cong_cu_clb";
import { hrefCong } from "@/lib/portal/dieu_huong";

/** QL4..QL6: lối vào của học sinh. Ban cán sự chỉ hiện với học sinh đang giữ vai trò đó. */
export default async function LienKetHocSinh({ locale, org, orgId, rest }: { locale: string; org: string; orgId: string; rest: Rest }) {
  const t = await getTranslations({ locale, namespace: "hocKy.hoatDong" });
  const v = await docViecBan(rest, orgId);
  const muc = [
    ["su-kien", t("suKien")],
    ["ho-so", t("hoSo")],
    ...(v.ok && v.data && v.data.length > 0 ? [["ban-can-su", t("banCanSu")]] : []),
  ];
  return (
    <nav className="row-actions no-print" aria-label={t("tieuDe")}>
      {muc.map(([d, n]) => <a key={d} className="cham" href={hrefCong(locale, `/s/${org}/${d}`)}>{n}</a>)}
    </nav>
  );
}
