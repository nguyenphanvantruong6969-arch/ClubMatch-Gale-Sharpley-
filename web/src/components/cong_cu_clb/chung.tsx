import { getTranslations } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import type { Flash } from "@/lib/portal/dieu_huong";

/** Thông báo sau khi gửi form, dùng khoá của namespace `hocKy`. */
export async function ThongBaoForm({ locale, flash }: { locale: string; flash: Flash }) {
  const h = await getTranslations({ locale, namespace: "hocKy" });
  return (
    <FlashView flash={flash} t={(k, v) => h(k as never, v as never)} coMa={(k) => h.has(k as never)}
      nhanGiaiDoan={(g) => h(`giaiDoanTrongCau.${g}` as never)} />
  );
}
