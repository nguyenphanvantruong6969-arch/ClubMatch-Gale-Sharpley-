import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import HangGap from "@/components/cong_cu_clb/HangGap";
import ThongBao from "@/components/hoc_ky/ThongBao";
import DonDangKyPa from "@/components/truong/DonDangKyPa";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docCheDo, LY_DO_TOI_DA } from "@/lib/che_do/chi_doc";
import { conHieuLuc, docMoKhoa, docTruong, LY_DO_MO_KHOA } from "@/lib/che_do/mo_khoa";
import { docFlash } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { docDonChoPa } from "@/lib/truong/dang_ky";
import { datCheDoAction, dongMoKhoaAction, moKhoaAction } from "./actions";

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
  const tc = await getTranslations({ locale, namespace: "portal" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const p = await layPhien();
  const [cheDo, don] = "loi" in p ? [null, null] : await Promise.all([docCheDo(p.rest), docDonChoPa(p.rest, "cho")]);
  const [moKhoa, truong] = "loi" in p ? [null, null] : await Promise.all([docMoKhoa(p.rest, p.uid), docTruong(p.rest)]);
  const tk = await getTranslations({ locale, namespace: "moKhoa" });
  const dsTruong = truong?.ok ? truong.data ?? [] : [];
  const tenTruong = (id: string) => dsTruong.find((x) => x.id === id)?.name ?? id.slice(0, 8);
  const dangMo = (moKhoa?.ok ? moKhoa.data ?? [] : []).filter((k) => conHieuLuc(k));
  const flash = docFlash(await searchParams);
  const ngay = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  const coDon = !!don?.ok && !!don.data;
  const chiDocBat = !!cheDo?.read_only;
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <h1>{tc("super.title")}</h1>
        <p className="row-actions">
          <span className="muted">{user.email}</span>
          <Link href="/sign-out" className="btn btn-secondary btn-small">{tc("signOut")}</Link>
        </p>
      </div>
      <FlashView flash={flash} t={(k, v) => th(k as never, v as never)} coMa={(k) => th.has(k as never)} nhanGiaiDoan={(g) => th(`giaiDoan.${g}` as never)} />
      {chiDocBat && (
        <div>
          <ThongBao loai="info" tieuDe={cheDo?.read_only_since ? t("dangBatTu", { luc: ngay(cheDo.read_only_since) }) : t("dangBat")} />
          <form action={datCheDoAction} className="consent-form">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="bat" value="0" />
            <button type="submit" className="btn btn-secondary">{t("tat")}</button>
          </form>
        </div>
      )}
      <div className="hai-cot">
        <div className="cot-chinh">{coDon && <DonDangKyPa locale={locale} don={don.data!} />}</div>
        <div className="cot-phu">
          {dangMo.length > 0 && (
            <section className="section" aria-labelledby="dang-mo">
              <h2 id="dang-mo">{tk("dangMo")}</h2>
              <ul className="list-rows">
                {dangMo.map((k) => (
                  <li key={k.id} className="list-row">
                    <span><strong>{tenTruong(k.org_id)}</strong><br /><span className="muted">{tk("denLuc", { luc: ngay(k.het_luc) })}, {k.ly_do}</span></span>
                    <form action={dongMoKhoaAction} className="row-actions">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={k.id} />
                      <button type="submit" className="btn btn-secondary btn-small">{tk("dong")}</button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="hang-gap-ds">
            {dsTruong.length > 0 && (
              <HangGap nhom="super" ten={tk("tieuDe")}>
                <p className="muted">{tk("moTa")}</p>
                <form action={moKhoaAction} className="consent-form">
                  <input type="hidden" name="locale" value={locale} />
                  <div className="field">
                    <label htmlFor="mk-truong">{tk("truong")}</label>
                    <select id="mk-truong" name="org" required defaultValue="">
                      <option value="" disabled>{tk("chonTruong")}</option>
                      {dsTruong.map((x) => (<option key={x.id} value={x.id}>{x.name} ({x.slug})</option>))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="mk-ly-do">{tk("lyDo")}</label>
                    <input id="mk-ly-do" name="ly_do" type="text" required minLength={LY_DO_MO_KHOA.min} maxLength={LY_DO_MO_KHOA.max} />
                    <span className="hint">{tk("lyDoGoiY")}</span>
                  </div>
                  <button type="submit" className="btn btn-secondary">{tk("mo")}</button>
                </form>
              </HangGap>
            )}
            {!chiDocBat && (
              <HangGap nhom="super" ten={t("title")} tinhTrang={t("dangTat")}>
                <p className="muted">{t("moTa")}</p>
                <form action={datCheDoAction} className="consent-form">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="bat" value="1" />
                  <div className="field">
                    <label htmlFor="ly-do">{t("lyDoNhan")}</label>
                    <input id="ly-do" name="ly_do" type="text" maxLength={LY_DO_TOI_DA} placeholder={t("lyDoGoiY")} />
                  </div>
                  <button type="submit" className="btn btn-secondary">{t("bat")}</button>
                </form>
              </HangGap>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
