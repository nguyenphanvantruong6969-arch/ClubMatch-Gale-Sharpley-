import { ngayGio } from "@/i18n/ngay_gio";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import DraftBanner from "@/components/DraftBanner";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { PHIEN_BAN_THOA_THUAN_DU_LIEU } from "@/lib/dong_y/phien_ban";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { kyThoaThuanAction } from "./actions";

export const dynamic = "force-dynamic";

type Org = { id: string; name: string; data_consent_signed_at: string | null };
type BanKy = { version: string; accepted_at: string };

/** A5: thỏa thuận xử lý dữ liệu giữa trường và ClubMatch. Trường phải ký trước khi mở cổng đăng ký (PRECHECK → OPEN). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "thoaThuan" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const tt = th.long;
  const coMa = (k: string) => th.has(k as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={th.giu("khongTimThay.title")} noiDung={th.giu("khongTimThay.body")} />;
  await requirePortal(locale as Locale, "/a/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th.giu(`${p.loi}.title`)} noiDung={th.giu(`${p.loi}.body`)} />;
  const o = await p.rest.select<Org>("organization", `slug=eq.${org}&select=id,name,data_consent_signed_at&limit=1`);
  const truong = o.ok ? o.data?.[0] : undefined;
  if (!truong) return <TrangCan tieuDe={th.giu("khongTimThay.title")} noiDung={th.giu("khongTimThay.body")} />;
  const k = await p.rest.select<BanKy>("consent", `org_id=eq.${truong.id}&kind=eq.school_data&select=version,accepted_at&order=accepted_at.desc&limit=1`);
  const banKy = k.ok ? k.data?.[0] : undefined;
  const flash = docFlash(await searchParams);
  const ngay = ngayGio(locale, { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" });
  const dieu = t.raw("dieu") as Array<{ title: string; body: string }>;
  const daKyBanHienTai = !!truong.data_consent_signed_at && banKy?.version === PHIEN_BAN_THOA_THUAN_DU_LIEU;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}`)}>← {t.giu("quayLai")}</LienKet>
      <DraftBanner />
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} />
      {truong.data_consent_signed_at ? (
        <ThongBao loai="ok" tieuDe={t.ghep((t, l) => t("daKy", { ngay: ngay(truong.data_consent_signed_at!, l), v: banKy?.version ?? "?" }))} />
      ) : (
        <ThongBao loai="info" tieuDe={t.giu("chuaKy")} />
      )}
      {daKyBanHienTai ? (
        <section className="section" aria-labelledby="noi-dung">
                <h2 id="noi-dung">{t.giu("noiDung", { v: PHIEN_BAN_THOA_THUAN_DU_LIEU })}</h2>
                <ol className="consent-points">
                  {dieu.map((_, i) => (<li key={i}>{t.doan((t) => { const d = (t.raw("dieu") as typeof dieu)[i]; return <><strong>{d.title}.</strong> {d.body}</>; })}</li>))}
                </ol>
                <p>
                  {t.giu("xemThem", { privacy: (c) => <Link href="/privacy">{c}</Link> })}
                </p>
              </section>
      ) : (
        <div className="hai-cot">
          <div className="cot-chinh">
            <section className="section" aria-labelledby="noi-dung">
              <h2 id="noi-dung">{t.giu("noiDung", { v: PHIEN_BAN_THOA_THUAN_DU_LIEU })}</h2>
              <ol className="consent-points">
                {dieu.map((_, i) => (<li key={i}>{t.doan((t) => { const d = (t.raw("dieu") as typeof dieu)[i]; return <><strong>{d.title}.</strong> {d.body}</>; })}</li>))}
              </ol>
              <p>
                {t.giu("xemThem", { privacy: (c) => <Link href="/privacy">{c}</Link> })}
              </p>
            </section>
          </div>
          <div className="cot-phu">
            <section className="section" aria-labelledby="ky">
              <h2 id="ky">{t.giu("kyTitle")}</h2>
              <form action={kyThoaThuanAction} className="consent-form">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="org" value={org} />
                <input type="hidden" name="orgId" value={truong.id} />
                <div className="field"><label htmlFor="ten">{t.giu("ten")}</label><input id="ten" name="ten" type="text" required maxLength={200} autoComplete="name" className="be-vua" placeholder={t("tenViDu")} /></div>
                <div className="field"><label htmlFor="cv">{t.giu("chucVu")}</label><input id="cv" name="chuc_vu" type="text" required maxLength={200} className="be-vua" placeholder={t("chucVuViDu")} /></div>
                <label className="check">
                  <input type="checkbox" name="uy_quyen" value="1" required />
                  <span>{t.giu("uyQuyen")}</span>
                </label>
                <NutGui className="btn btn-primary">{t.giu("nut")}</NutGui>
              </form>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
