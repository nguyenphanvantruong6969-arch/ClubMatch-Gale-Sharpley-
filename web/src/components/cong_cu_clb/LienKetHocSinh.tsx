import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import HangLienKet from "@/components/hoc_ky/HangLienKet";
import HinhDi from "@/components/ui/HinhDi";
import type { TenHinh } from "@/lib/giao_dien/hinh_di";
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
  const muc: [string, React.ReactNode, TenHinh][] = [
    ["phu-huynh", t.giu("phuHuynh"), "phuHuynh"],
    ["su-kien", t.giu("suKien"), "suKien"],
    ["ho-so", t.giu("hoSo"), "hoSo"],
    ...(v.ok && v.data && v.data.length > 0 ? [["ban-can-su", t.giu("banCanSu"), "banCanSu"] as [string, React.ReactNode, TenHinh]] : []),
  ];
  if (hang) return <>{muc.map(([d, n, h]) => <HangLienKet key={d} hinh={h} href={hrefCong(locale, `/s/${org}/${d}`)} ten={n} />)}</>;
  return (
    // BT2: mỗi nơi một hàng có hình và tên, thay cho các liên kết dính liền nhau trên một dòng.
    <nav className="hang-gap-ds no-print" aria-label={t("tieuDe")}>
      {truoc.map((x, i) => (
        <LienKet key={`truoc-${i}`} className="hang-lk" href={x.href} data-loi-ket-qua={x.loiKetQua ? "" : undefined}>
          <span className="co-hinh-di"><HinhDi ten="ketQua" />{x.nhan}</span>
        </LienKet>
      ))}
      {muc.map(([d, n, h]) => (
        <LienKet key={d} className="hang-lk" href={hrefCong(locale, `/s/${org}/${d}`)}>
          <span className="co-hinh-di"><HinhDi ten={h} />{n}</span>
        </LienKet>
      ))}
    </nav>
  );
}
