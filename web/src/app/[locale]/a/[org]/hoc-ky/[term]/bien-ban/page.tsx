import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

import BienBanView from "@/components/bien_ban/BienBanView";
import { docBienBan } from "@/lib/phan_bo/bien_ban";
import { lanTuUrl } from "@/lib/phan_bo/cong_bang";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

/** BS3: biên bản bốc thăm (admin). Mặc định lần xếp đã chọn; `?lan=<uuid>` xem một lần xếp thử (ghi mô phỏng). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const [o, hk] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !hk.ok || !hk.data || hk.data.org_id !== o.data.id) return khong;

  const t = await getTranslations({ locale, namespace: "bs3.bienBan" });
  const r = await docBienBan(p.rest, term, lanTuUrl((await searchParams).lan, UUID));
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0], (k) => h.has(k as never)))} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb no-print" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.data.name}</LienKet>
      <div className="page-head">
        <p className="chi-in">{o.data.name}, {hk.data.name}</p>
        <h1>{t.giu("tieuDe")}</h1>
      </div>
      <BienBanView locale={locale} d={r.data} />
    </div>
  );
}
