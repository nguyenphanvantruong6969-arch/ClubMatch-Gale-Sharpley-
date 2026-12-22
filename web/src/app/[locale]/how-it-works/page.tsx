import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import TinNhanKhach from "@/components/TinNhanKhach";
import { ClbLazy, SoSanhLazy } from "@/components/trang/MoPhongLazy";
import XemTruocSanPham from "@/components/trang/XemTruocSanPham";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";

const STEPS = ["s1", "s2", "s3", "s4"] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return pageMetadata(locale, "/how-it-works");
}

/** Step 1 in small pieces: one lead line, the three club types as a list, then medals (Miller's law). */
function StepOneDetail() {
  const t = useTranslations("how.steps.s1");
  const types = t.raw("types") as Array<{ name: string; body: string }>;
  return (
    <>
      <p>{t("typesLead")}</p>
      <ul className="flow-list">
        {types.map((ty) => (
          <li key={ty.name}>
            <strong>{ty.name}:</strong> {ty.body}
          </li>
        ))}
      </ul>
      <p>{t("medals")}</p>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("how");
  const m = useTranslations("meta");
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m("/how-it-works.title")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <ol className="flow">
        {STEPS.map((s, i) => (
          <li key={s} className="flow-step">
            <span className="flow-num num" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h2>{t(`steps.${s}.name`)}</h2>
              <p>{t(`steps.${s}.body`)}</p>
              {s === "s1" && <StepOneDetail />}
              {s === "s3" && (
                <TinNhanKhach ns={NS_TRANG.moPhong}>
                  <ClbLazy />
                </TinNhanKhach>
              )}
            </div>
          </li>
        ))}
      </ol>
      <section className="section" aria-labelledby="gio-h">
        <h2 id="gio-h">{t("gioTitle")}</h2>
        <p>{t("gioBody")}</p>
        <TinNhanKhach ns={NS_TRANG.moPhong}>
          <SoSanhLazy />
        </TinNhanKhach>
      </section>
      <section className="section example">
        <div>
          <h2>{t("exampleTitle")}</h2>
          <p>{t("exampleBody")}</p>
          <p>
            <Link href="/demo" className="btn btn-primary">
              {t("ctaDemo")}
            </Link>
          </p>
        </div>
        <XemTruocSanPham />
      </section>
    </div>
  );
}
