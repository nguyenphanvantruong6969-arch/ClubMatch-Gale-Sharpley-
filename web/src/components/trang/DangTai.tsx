import { getTranslations } from "next-intl/server";

/**
 * UI12: khung chờ khi trang cổng đang lấy dữ liệu (Next hiện ngay `loading.tsx` lúc bấm liên kết, nên người dùng thấy
 * phản hồi tức thì thay vì màn hình đứng yên). Trình đọc màn hình nghe "Đang tải trang" (`role="status"`).
 */
export default async function DangTai() {
  const t = await getTranslations("a11y");
  return (
    <div className="wrap page portal" role="status" aria-live="polite">
      <span className="visually-hidden">{t("loading")}</span>
      <div className="skel" aria-hidden="true">
        <div className="skel-line is-title" />
        <div className="skel-line" />
        <div className="skel-line is-short" />
        <div className="skel-line skel-card" />
        <div className="skel-line skel-card" />
      </div>
    </div>
  );
}
