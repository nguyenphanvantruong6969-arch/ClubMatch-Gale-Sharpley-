import { useTranslations } from "@/i18n/dich";

export default function DraftBanner() {
  const t = useTranslations("draft");
  return (
    <p className="draft-banner" role="note">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d="M4 16l1-4 8-8 3 3-8 8zM12 5l3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <span>{t.doan((t) => <><strong>DRAFT.</strong> {t("banner")} <span className="draft-date">{t("updated")}</span></>)}</span>
    </p>
  );
}
