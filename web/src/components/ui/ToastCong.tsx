import { getTranslations } from "@/i18n/dich_may_chu";
import type { ReactNode } from "react";
import { ToastProvider } from "./Toast";

/** Bọc các trang cổng (a / s / t) bằng vùng thông báo. Không đặt ở layout gốc để trang giới thiệu không tải thêm JavaScript. */
export default async function ToastCong({ children }: { children: ReactNode }) {
  const t = await getTranslations("px1");
  return <ToastProvider closeLabel={t("close")}>{children}</ToastProvider>;
}
