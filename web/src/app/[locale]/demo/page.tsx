import { useTranslations } from "@/i18n/dich";
import { getLocale } from "next-intl/server";
import DemoClient from "@/components/demo/DemoClient";
import TinNhanKhach from "@/components/TinNhanKhach";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/demo");
}

export default function Page() {
  const t = useTranslations("demo");
  const m = useTranslations("meta");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m.giu("/demo.title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <TinNhanKhach ns={NS_TRANG.demo}>
        <DemoClient />
      </TinNhanKhach>
    </div>
  );
}
