import NutGui from "@/components/ui/NutGui";
import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import TrangCan from "@/components/hoc_ky/TrangCan";
import HangLienKet from "@/components/hoc_ky/HangLienKet";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { saoChepHocKyAction, taoHocKy } from "./actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const flash = docFlash(await searchParams);
  const dsHocKy = ds.data ?? [];
  return (
    <div className="wrap page portal">
      <div className="page-head">
        <h1>{t("admin.title")}</h1>
      </div>
      <FlashView flash={flash} t={tt} coMa={(k) => t.has(k as never)} nhanGiaiDoan={(g) => t(`giaiDoanTrongCau.${g}` as never)} />
      {dsHocKy.length === 0 ? (
        <section className="section" aria-labelledby="tao">
          <h2 id="tao">{t("admin.taoTieuDe")}</h2>
          <p className="muted">{t("admin.chuaCo")}</p>
          <form action={taoHocKy} className="form-grid">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="org" value={org} />
            <input type="hidden" name="orgId" value={o.data.id} />
            <div className="field">
              <label htmlFor="ten">{t("admin.tenLabel")}</label>
              <input id="ten" name="ten" type="text" required maxLength={200} />
              <span className="hint">{t("admin.tenHint")}</span>
            </div>
            <div className="row-actions"><NutGui className="btn btn-primary">{t("admin.taoNut")}</NutGui></div>
          </form>
        </section>
      ) : (
        <div className="hai-cot">
          <div className="cot-chinh">
            <section className="section" aria-labelledby="ds">
              <h2 id="ds">{t("admin.danhSach")}</h2>
              <div className="hang-gap-ds">
                {dsHocKy.map((h) => (
                  <HangLienKet key={h.id} href={hrefCong(locale, `/a/${org}/hoc-ky/${h.id}`)} ten={h.name} tinhTrang={t(`giaiDoan.${h.phase}` as never)} />
                ))}
              </div>
            </section>
          </div>
          <div className="cot-phu">
            <div className="hang-gap-ds">
              <HangGap nhom="hk" ten={t("admin.taoTieuDe")}>
                <form action={taoHocKy} className="form-grid">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="org" value={org} />
                  <input type="hidden" name="orgId" value={o.data.id} />
                  <div className="field">
                    <label htmlFor="ten">{t("admin.tenLabel")}</label>
                    <input id="ten" name="ten" type="text" required maxLength={200} />
                    <span className="hint">{t("admin.tenHint")}</span>
                  </div>
                  <div className="row-actions"><NutGui className="btn btn-primary">{t("admin.taoNut")}</NutGui></div>
                </form>
              </HangGap>
              <HangGap nhom="hk" ten={t("admin.saoChepTieuDe")}>
                <p className="muted">{t("admin.saoChepMoTa")}</p>
                <form action={saoChepHocKyAction} className="form-grid">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="org" value={org} />
                  <div className="field">
                    <label htmlFor="nguon">{t("admin.nguonLabel")}</label>
                    <select id="nguon" name="nguon" required>
                      {dsHocKy.map((h) => (<option key={h.id} value={h.id}>{h.name}</option>))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="ten2">{t("admin.tenLabel")}</label>
                    <input id="ten2" name="ten" type="text" required maxLength={200} />
                  </div>
                  <div className="row-actions"><NutGui className="btn btn-secondary">{t("admin.saoChepNut")}</NutGui></div>
                </form>
              </HangGap>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
