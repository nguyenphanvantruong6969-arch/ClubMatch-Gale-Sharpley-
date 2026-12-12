import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import PortalPlaceholder from "@/components/PortalPlaceholder";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docCheDo, LY_DO_TOI_DA } from "@/lib/che_do/chi_doc";
import { docFlash } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { datCheDoAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/super");
}

export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requirePortal(locale as Locale, "/super");
  const t = await getTranslations({ locale, namespace: "chiDoc" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const p = await layPhien();
  const cheDo = "loi" in p ? null : await docCheDo(p.rest);
  const flash = docFlash(await searchParams);
  const ngay = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  return (
    <>
      <PortalPlaceholder kind="super" email={user.email} />
      <div className="wrap page portal">
        <section className="section" aria-labelledby="che-do">
          <h2 id="che-do">{t("title")}</h2>
          <p className="lede">{t("moTa")}</p>
          <FlashView flash={flash} t={(k, v) => th(k as never, v as never)} coMa={(k) => th.has(k as never)} nhanGiaiDoan={(g) => th(`giaiDoan.${g}` as never)} />
          {cheDo?.read_only ? (
            <>
              <ThongBao loai="info" tieuDe={cheDo.read_only_since ? t("dangBatTu", { luc: ngay(cheDo.read_only_since) }) : t("dangBat")} />
              <form action={datCheDoAction} className="consent-form">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="bat" value="0" />
                <button type="submit" className="btn btn-primary">{t("tat")}</button>
              </form>
            </>
          ) : (
            <form action={datCheDoAction} className="consent-form">
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="bat" value="1" />
              <div className="field">
                <label htmlFor="ly-do">{t("lyDoNhan")}</label>
                <input id="ly-do" name="ly_do" type="text" maxLength={LY_DO_TOI_DA} placeholder={t("lyDoGoiY")} />
              </div>
              <button type="submit" className="btn btn-secondary">{t("bat")}</button>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
