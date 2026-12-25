import { ngayGio } from "@/i18n/ngay_gio";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docPhuHuynhCuaEm, hienMa } from "@/lib/phu_huynh/du_lieu";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { goPhuHuynhAction, huyMaAction, taoMaAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/** D5: học sinh tạo mã cho phụ huynh, xem mã còn hiệu lực, xem và gỡ phụ huynh đã liên kết. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  const flash = docFlash(await searchParams);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "phuHuynhEm" });
  const hh = h.long;
  if (!SLUG.test(org)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const r = await docPhuHuynhCuaEm(p.rest, o.data.id);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never)))} />;
  const { ma, phu_huynh } = r.data;
  const ngay = ngayGio(locale, { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
  const trangPh = getPathname({ href: "/parent", locale: locale as Locale });
  const an = (ten: string, v: string) => <input type="hidden" name={ten} value={v} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/s/${org}/ket-qua`)}>← {t.giu("veKetQua")}</LienKet>
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <FlashView flash={flash} t={hh} coMa={(k) => h.has(k as never)} />
      <div className="hai-cot">
      <div className="cot-chinh">
      <section className="section" aria-labelledby="ma">
        <h2 id="ma">{t.giu("ma.tieuDe")}</h2>
        <ol>
          <li>{t.giu("ma.buoc1")}</li>
          <li>{t.giu("ma.buoc2", { trang: trangPh })}</li>
          <li>{t.giu("ma.buoc3")}</li>
        </ol>
        {ma.length > 0 && (
          <ul className="notice-list">
            {ma.map((m) => (
              <li key={m.id} className="notice-item">
                <p className="notice-text"><strong className="invite-code">{hienMa(m.ma)}</strong></p>
                <p className="muted">{t.ghep((t, l) => t("ma.hetHan", { ngay: ngay(m.het_han, l) }))}</p>
                <form action={huyMaAction} className="row-actions">
                  {an("locale", locale)}{an("org", org)}{an("id", m.id)}
                  <NutGui className="link-btn">{t.giu("ma.huy")}</NutGui>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={taoMaAction} className="row-actions">
          {an("locale", locale)}{an("org", org)}
          <NutGui className="btn btn-primary" disabled={ma.length >= 5}>{t.giu("ma.tao")}</NutGui>
        </form>
        {ma.length >= 5 && <p className="hint">{t.giu("ma.toiDa")}</p>}
      </section>
      </div>
      <div className="cot-phu">
      <section className="section" aria-labelledby="ds">
        <h2 id="ds">{t.giu("ds.tieuDe")}</h2>
        {phu_huynh.length === 0 ? (
          <p className="muted">{t.giu("ds.rong")}</p>
        ) : (
          <ul className="notice-list">
            {phu_huynh.map((x) => (
              <li key={x.user_id} className="notice-item">
                <p className="notice-text"><strong>{x.ten || x.email || t.giu("ds.khongTen")}</strong>{x.ten && x.email ? <span className="muted"> · {x.email}</span> : null}</p>
                {x.tu && <p className="muted">{t.ghep((t, l) => t("ds.tu", { ngay: ngay(x.tu, l) }))}</p>}
                <form action={goPhuHuynhAction} className="row-actions">
                  {an("locale", locale)}{an("org", org)}{an("phu_huynh", x.user_id)}{an("hoc_sinh", p.uid)}
                  <NutGui className="link-btn">{t.giu("ds.go")}</NutGui>
                </form>
              </li>
            ))}
          </ul>
        )}
        <ThongBao loai="info" tieuDe={t.giu("ds.thay")} />
      </section>
      </div>
      </div>
    </div>
  );
}
