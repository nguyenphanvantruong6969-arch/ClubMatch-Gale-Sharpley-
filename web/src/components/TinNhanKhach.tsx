import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { chonTinNhan } from "@/i18n/tin_nhan_khach";

/** UI11: bọc một thành phần client cần nhóm bản dịch riêng (xem `NS_TRANG`), để trang khác không phải tải nhóm đó. */
export default async function TinNhanKhach({ ns, children }: { ns: readonly string[]; children: React.ReactNode }) {
  const messages = await getMessages();
  return <NextIntlClientProvider messages={chonTinNhan(messages, ns)}>{children}</NextIntlClientProvider>;
}
