import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";
import { docDonCuaToi } from "@/lib/truong/dang_ky";
import { guiDonAction, rutDonAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/register-school");
}

const CHIP: Record<string, string> = { cho: "chip chip-can", duyet: "chip chip-ok", tu_choi: "chip", huy: "chip" };

/** D7: một thầy cô đăng ký trường của mình; quản trị nền tảng duyệt rồi người nộp thành quản trị của trường. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const flash = docFlash(await searchParams);
  setRequestLocale(locale);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "dangKyTruong" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const p = await layPhien();
  if ("loi" in p) {
    if (p.loi === "canDangNhap") return redirect({ href: { pathname: "/sign-in", query: { tu: "truong" } }, locale: locale as Locale });
    return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  }
  const r = await docDonCuaToi(p.rest);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0] ?? { code: "loi_chung", params: {} }, (k) => h.has(k as never))} />;
  const don = r.data;
  const dangCho = don.some((d) => d.trang_thai === "cho");
  const ngay = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  const goc = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <FlashView flash={flash} t={hh} coMa={(k) => h.has(k as never)} nhanGiaiDoan={(g) => hh(`giaiDoanTrongCau.${g}`)} />
      {don.length > 0 && (
        <section className="section" aria-labelledby="don">
          <h2 id="don">{t("don.tieuDe")}</h2>
          <ul className="notice-list">
            {don.map((d) => (
              <li key={d.id} className="notice-item">
                <p className="notice-text"><strong>{d.ten_truong}</strong> <span className={CHIP[d.trang_thai] ?? "chip"}>{t(`trangThai.${d.trang_thai}` as never)}</span></p>
                <p className="muted">{t("don.guiLuc", { ngay: ngay(d.created_at) })}</p>
                {d.trang_thai === "cho" && (
                  <>
                    <p>{t("don.choGiaiThich")}</p>
                    <form action={rutDonAction} className="row-actions">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={d.id} />
                      <NutGui className="link-btn">{t("don.rut")}</NutGui>
                    </form>
                  </>
                )}
                {d.trang_thai === "tu_choi" && d.ly_do_tu_choi && <p>{t("don.lyDo", { ly_do: d.ly_do_tu_choi })}</p>}
                {d.trang_thai === "duyet" && d.org_slug && SLUG.test(d.org_slug) && (
                  <p><LienKet className="btn btn-primary" href={hrefCong(locale, `/a/${d.org_slug}`)}>{t("don.vaoTruong")}</LienKet></p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!dangCho && (
        <section className="section" aria-labelledby="form">
          <h2 id="form">{t("form.tieuDe")}</h2>
          <p className="muted">{t("form.moTa")}</p>
          <form action={guiDonAction} className="form-grid">
            <input type="hidden" name="locale" value={locale} />
            <div className="field">
              <label htmlFor="ten">{t("form.ten")}</label>
              <input id="ten" name="ten" type="text" required minLength={3} maxLength={200} autoComplete="organization" />
            </div>
            <div className="field">
              <label htmlFor="slug">{t("form.slug")}</label>
              <input id="slug" name="slug" type="text" minLength={2} maxLength={63} pattern="[a-z0-9][a-z0-9\-]{1,62}"
                autoCapitalize="none" spellCheck={false} />
              <span className="hint">{t("form.slugHint", { vi_du: `${goc}/a/thpt-chu-van-an` })}</span>
            </div>
            <div className="field">
              <label htmlFor="tinh">{t("form.tinh")}</label>
              <input id="tinh" name="tinh" type="text" required minLength={2} maxLength={80} autoComplete="address-level1" />
            </div>
            <div className="field">
              <label htmlFor="chuc_vu">{t("form.chucVu")}</label>
              <input id="chuc_vu" name="chuc_vu" type="text" required minLength={2} maxLength={80} autoComplete="organization-title" />
            </div>
            <div className="field">
              <label htmlFor="so_hs">{t("form.soHs")}</label>
              <input id="so_hs" name="so_hs" type="number" required min={1} max={20000} inputMode="numeric" />
            </div>
            <div className="field">
              <label htmlFor="ghi_chu">{t("form.ghiChu")}</label>
              <textarea id="ghi_chu" name="ghi_chu" maxLength={1000} rows={3} />
              <span className="hint">{t("form.ghiChuHint")}</span>
            </div>
            <NutGui className="btn btn-primary">{t("form.nut")}</NutGui>
          </form>
        </section>
      )}
    </div>
  );
}
