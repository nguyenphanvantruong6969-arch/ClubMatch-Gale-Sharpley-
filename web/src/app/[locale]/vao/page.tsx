import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import TinNhanKhach from "@/components/TinNhanKhach";
import VaoForm from "@/components/vao/VaoForm";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { privateMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/vao");
}

/** MD4: học sinh / giáo viên vào bằng mã cá nhân trên phiếu (gõ hoặc quét QR). Không email, không chờ duyệt. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "vao" });
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t("title")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <TinNhanKhach ns={NS_TRANG.vao}>
        <VaoForm locale={locale} siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null} />
      </TinNhanKhach>
      <p className="muted small">{t("matPhieu")}</p>
      <p className="muted small"><Link href="/sign-in">{t("dangNhapEmail")}</Link></p>
    </div>
  );
}
