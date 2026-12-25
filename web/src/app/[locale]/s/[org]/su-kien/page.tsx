import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import { dangKySuKienAction } from "@/app/[locale]/cong-cu-clb/actions";
import { ThongBaoForm } from "@/components/cong_cu_clb/chung";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { docSuKienCuaToi, ngayHien } from "@/lib/phan_bo/cong_cu_clb";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/** QL6: học sinh xem sự kiện đã duyệt, đăng ký hoặc huỷ; dưới là các sự kiện đã tham gia. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  await requirePortal(locale as Locale, "/s/[org]", org);
  const t = await getTranslations({ locale, namespace: "hocKy.suKien" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const r = await docSuKienCuaToi(p.rest, o.data.id);
  const d = r.ok && r.data ? r.data : { sap_toi: [], da_tham_gia: [] };
  const an = (k: string, v: string) => <input type="hidden" name={k} value={v} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/s/${org}`)}>← {t.giu("veCong")}</LienKet>
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
      </div>
      <ThongBaoForm locale={locale} flash={docFlash(await searchParams)} />
      <div className={d.da_tham_gia.length > 0 ? "hai-cot" : undefined}>
      <div className="cot-chinh">
      {d.sap_toi.length === 0 ? <p>{t.giu("chuaCoSapToi")}</p> : (
        <ul className="notice-list d-hang">
          {d.sap_toi.map((s) => {
            const het = !s.da_dang_ky && s.so_cho !== null && s.so_dang_ky >= s.so_cho;
            return (
              <li key={s.id} className="notice-item">
                <p className="notice-text"><strong>{s.ten}</strong></p>
                <p>{[ngayHien(s.ngay, locale), s.dia_diem, s.club_name].filter(Boolean).join(", ")}</p>
                {s.mo_ta && <p className="giu-dong">{s.mo_ta}</p>}
                <p className="muted">
                  {s.so_cho === null ? t("daDangKySo", { n: s.so_dang_ky }) : t("cho", { n: s.so_dang_ky, cho: s.so_cho })}
                  {s.da_dang_ky ? `. ${t("banDaDangKy")}` : ""}
                </p>
                {het ? <p className="muted">{t.giu("hetCho")}</p> : (
                  <form action={dangKySuKienAction} className="notice-actions">
                    {an("locale", locale)}{an("org", org)}{an("trang", "suKienHs")}{an("id", s.id)}{an("dang_ky", s.da_dang_ky ? "0" : "1")}
                    <NutGui className="link-btn">{s.da_dang_ky ? t.giu("huyDangKy") : t.giu("dangKy")}</NutGui>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
      </div>
      {d.da_tham_gia.length > 0 && (
      <div className="cot-phu">
      {d.da_tham_gia.length > 0 && (
        <section className="section" aria-labelledby="da">
          <h2 id="da">{t.giu("daThamGia")}</h2>
          <ul className="notice-list">
            {d.da_tham_gia.map((s) => (
              <li key={s.id} className="notice-item">
                <p className="notice-text"><strong>{s.ten}</strong></p>
                <p className="muted">{[ngayHien(s.ngay, locale), s.club_name].join(", ")}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
      )}
      </div>
    </div>
  );
}
