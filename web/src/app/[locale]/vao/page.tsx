import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import { Link } from "@/i18n/navigation";
import TinNhanKhach from "@/components/TinNhanKhach";
import VaoForm from "@/components/vao/VaoForm";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { privateMetadata } from "@/lib/seo";
import { duongQuayLai } from "@/lib/portal/quay_lai";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/vao");
}

/** MD4: học sinh / giáo viên vào bằng mã cá nhân trên phiếu (gõ hoặc quét QR). Không email, không chờ duyệt. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ve = duongQuayLai((await searchParams).ve);
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "vao" });
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <TinNhanKhach ns={NS_TRANG.vao}>
        <VaoForm locale={locale} ve={ve} siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null} />
      </TinNhanKhach>
      <p className="muted small">{t.giu("matPhieu")}</p>
      <p className="muted small">{ve ? <Link href={{ pathname: "/sign-in", query: { ve } }}>{t.giu("dangNhapEmail")}</Link> : <Link href="/sign-in">{t.giu("dangNhapEmail")}</Link>}</p>
    </div>
  );
}
