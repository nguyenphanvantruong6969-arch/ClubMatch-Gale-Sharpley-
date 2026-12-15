"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/**
 * UI12: lỗi bất ngờ ở một trang không làm trắng màn hình. Đầu trang / chân trang vẫn còn (layout giữ nguyên),
 * người dùng có nút "Thử lại" (dựng lại phần trang) và lối về trang chủ. Chỉ hiện mã `digest` (không lộ chữ lỗi gốc);
 * lỗi máy chủ đã được báo qua `onRequestError` (instrumentation.ts).
 */
export default function LoiTrang({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errors.trang");
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="wrap page" role="alert">
      <div className="page-head">
        <h1>{t("title")}</h1>
        <p className="lede">{t("body")}</p>
        {error.digest ? <p className="note">{t("ma", { ma: error.digest })}</p> : null}
        <p className="band-actions">
          <button type="button" className="btn btn-primary" onClick={() => reset()}>
            {t("retry")}
          </button>
          <Link href="/" className="btn btn-secondary">
            {t("home")}
          </Link>
        </p>
      </div>
    </div>
  );
}
