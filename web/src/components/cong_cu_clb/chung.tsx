import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import type { Flash } from "@/lib/portal/dieu_huong";

/** Thông báo sau khi gửi form, dùng khoá của namespace `hocKy`. */
export async function ThongBaoForm({ locale, flash }: { locale: string; flash: Flash }) {
  const h = await getTranslations({ locale, namespace: "hocKy" });
  return (
    <FlashView flash={flash} t={h.long} coMa={(k) => h.has(k as never)}
      />
  );
}
