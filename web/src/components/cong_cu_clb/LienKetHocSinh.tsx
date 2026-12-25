import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import HangLienKet from "@/components/hoc_ky/HangLienKet";
import type { Rest } from "@/lib/db/rest";
import { docViecBan } from "@/lib/phan_bo/cong_cu_clb";
import { hrefCong } from "@/lib/portal/dieu_huong";

/** QL4..QL6: lối vào của học sinh. Ban cán sự chỉ hiện với học sinh đang giữ vai trò đó. */
export default async function LienKetHocSinh({ locale, org, orgId, rest, truoc = [], hang = false }: {
  locale: string; org: string; orgId: string; rest: Rest;
  /** TH1: đường dẫn đứng trước; `loiKetQua` đánh dấu trang đã có lối vào kết quả để dải báo phía trên không lặp lại. */
  truoc?: { href: string; nhan: React.ReactNode; loiKetQua?: boolean }[];
  /** GG1: trả về từng hàng `.hang-lk` để nhập vào một nhóm hàng có sẵn. */
  hang?: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "hocKy.hoatDong" });
  const v = await docViecBan(rest, orgId);
  const muc: [string, React.ReactNode][] = [
    ["su-kien", t.giu("suKien")],
    ["ho-so", t.giu("hoSo")],
    ...(v.ok && v.data && v.data.length > 0 ? [["ban-can-su", t.giu("banCanSu")] as [string, React.ReactNode]] : []),
  ];
  if (hang) return <>{muc.map(([d, n]) => <HangLienKet key={d} href={hrefCong(locale, `/s/${org}/${d}`)} ten={n} />)}</>;
  return (
    <nav className={truoc.length ? "row-actions no-print lien-ket-clb" : "row-actions no-print"} aria-label={t("tieuDe")}>
      {truoc.map((x, i) => <LienKet key={`truoc-${i}`} className="cham" href={x.href} data-loi-ket-qua={x.loiKetQua ? "" : undefined}>{x.nhan}</LienKet>)}
      {muc.map(([d, n]) => <LienKet key={d} className="cham" href={hrefCong(locale, `/s/${org}/${d}`)}>{n}</LienKet>)}
    </nav>
  );
}
