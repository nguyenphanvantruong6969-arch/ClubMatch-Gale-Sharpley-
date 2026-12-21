import { useTranslations } from "next-intl";
import DraftBanner from "./DraftBanner";

type Section = { title: string; body: string };

/** Shared layout for the privacy and terms drafts: title, DRAFT banner, titled sections from messages `<ns>.sections`.
 *  A body may hold several paragraphs separated by a blank line. `<ns>.credit` is the licence credit line (PX4). */
export default function ProsePage({ ns }: { ns: "privacy" | "terms" }) {
  const t = useTranslations(ns);
  const m = useTranslations("meta");
  const sections = t.raw("sections") as Section[];
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{m(`/${ns}.title`)}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <DraftBanner />
      <div className="prose reveal-group">
        {sections.map((s) => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            {s.body.split("\n\n").map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}
        <p className="credit">{t("credit")}</p>
      </div>
    </div>
  );
}
