import { useTranslations } from "@/i18n/dich";
import { getLocale } from "next-intl/server";
import TinNhanKhach from "@/components/TinNhanKhach";
import DaiHinh from "@/components/trang/DaiHinh";
import LoiIch from "@/components/trang/LoiIch";
import { ClbLazy, SoSanhLazy } from "@/components/trang/MoPhongLazy";
import XemTruocSanPham from "@/components/trang/XemTruocSanPham";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";

const STEPS = ["s1", "s2", "s3", "s4"] as const;

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(locale, "/how-it-works");
}

/** Step 1 in small pieces: one lead line, the three club types as a list, then medals (Miller's law). */
function StepOneDetail() {
  const t = useTranslations("how.steps.s1");
  const types = t.raw("types") as Array<{ name: string; body: string }>;
  return (
    <>
      <p>{t.giu("typesLead")}</p>
      <ul className="flow-list">
        {types.map((_, i) => (
          <li key={i}>{t.doan((t) => { const ty = (t.raw("types") as typeof types)[i]; return <><strong>{ty.name}:</strong> {ty.body}</>; })}</li>
        ))}
      </ul>
      <p>{t.giu("medals")}</p>
    </>
  );
}

export default function Page() {
  const t = useTranslations("how");
  const m = useTranslations("meta");
  const h = useTranslations("home.loiIch");
  return (
    <div className="wrap page trang-doc">
      <div className="page-head">
        <h1>{m.giu("/how-it-works.title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <ol className="flow">
        {STEPS.map((s, i) => (
          <li key={s} className="flow-step">
            <span className="flow-num num" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h2>{t.giu(`steps.${s}.name`)}</h2>
              <p>{t.giu(`steps.${s}.body`)}</p>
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
        <h2 id="gio-h">{t.giu("gioTitle")}</h2>
        <p>{t.giu("gioBody")}</p>
        <TinNhanKhach ns={NS_TRANG.moPhong}>
          <SoSanhLazy />
        </TinNhanKhach>
      </section>
      {/* TD3: thẻ lợi ích chuyển từ trang đầu sang đây. */}
      <section className="section" aria-labelledby="loi-h">
        <h2 id="loi-h">{h.giu("title")}</h2>
        <LoiIch />
        <DaiHinh />
      </section>
      <section className="section example">
        <div>
          <h2>{t.giu("exampleTitle")}</h2>
          <p>{t.giu("exampleBody")}</p>
          <p>
            <Link href="/demo" className="btn btn-primary">
              {t.giu("ctaDemo")}
            </Link>
          </p>
        </div>
        <XemTruocSanPham />
      </section>
    </div>
  );
}
