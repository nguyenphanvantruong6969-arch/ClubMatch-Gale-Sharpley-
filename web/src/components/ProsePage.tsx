import { useLocale } from "next-intl";
import { useTranslations } from "@/i18n/dich";
import { giuChu } from "@/i18n/giu_cho";
import DraftBanner from "./DraftBanner";

type Section = { title: string; body: string };

/** Shared layout for the privacy and terms drafts: title, DRAFT banner, titled sections from messages `<ns>.sections`.
 *  A body may hold several paragraphs separated by a blank line. `<ns>.credit` is the licence credit line (PX4). */
export default function ProsePage({ ns }: { ns: "privacy" | "terms" }) {
  const t = useTranslations(ns), l = useLocale();
  const m = useTranslations("meta");
  const sections = t.raw("sections") as Section[];
  const kia = t.rawKia("sections") as Section[] | undefined;
  return (
    <div className="wrap page trang-doc">
      <div className="page-head">
        <h1>{m.giu(`/${ns}.title`)}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <DraftBanner />
      <div className="prose">
        {sections.map((s, i) => (
          <section key={i}>
            <h2>{t.giuRaw(`sections.${i}.title`)}</h2>
            {s.body.split("\n\n").map((p, k) => (
              <p key={k}>{giuChu(p, kia?.[i]?.body.split("\n\n")[k], l)}</p>
            ))}
          </section>
        ))}
        <p className="credit">{t.giu("credit")}</p>
      </div>
    </div>
  );
}
