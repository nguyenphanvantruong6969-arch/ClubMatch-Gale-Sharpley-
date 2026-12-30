import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import DangKyOffline from "@/components/DangKyOffline";
import { connection } from "next/server";
import BangDongYCookie from "@/components/BangDongYCookie";
import CanhTrinhDuyet from "@/components/CanhTrinhDuyet";
import BaoDangXuLy from "@/components/BaoDangXuLy";
import DangMo from "@/components/DangMo";
import GiuCheDo from "@/components/GiuCheDo";
import GiuNgonNgu from "@/components/GiuNgonNgu";
import PhanHoiVui from "@/components/PhanHoiVui";
import PhanTich from "@/components/PhanTich";
import SuKienVao from "@/components/vao/SuKienVao";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { DOAN_CHUNG, LOCALES, SITE_URL } from "@/i18n/config";
import { NS_CHUNG, chonTinNhan } from "@/i18n/tin_nhan_khach";
import { COOKIE_PHIEN } from "@/lib/auth/neon";
import { docCookieMay } from "@/lib/bao_mat/ten_cookie";
import { cheDoTuCookie, MAU_THANH, TEN_COOKIE } from "@/lib/giao_dien/che_do";
import { COOKIE_TRINH_DUYET } from "@/lib/giao_dien/trinh_duyet";
import "../globals.css";

const bvp = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "vietnamese"],
  display: "swap",
  // UI11: 4 độ đậm x 3 bộ chữ = 12 tệp. Tải trước cả 12 làm chúng giành băng thông với HTML và JS trên mạng chậm;
  // để trình duyệt tự tải khi CSS cần (chữ hiện ngay bằng phông dự phòng đã chỉnh cỡ, không xô lệch bố cục).
  preload: false,
  variable: "--font-bvp",
});

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "brand" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("name"), template: `%s · ${t("name")}` },
    other: { "text-scale": "scale" },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = await getLocale();
  // NN1: `[locale]` chỉ còn là chỗ gắn cây trang chung; địa chỉ không qua proxy (có dấu chấm) thì không phải trang của web.
  if ((await params).locale !== DOAN_CHUNG) notFound();
  // BM6: CSP có nonce chỉ dùng được khi trang được vẽ theo từng yêu cầu (trang dựng sẵn lúc build không có nonce,
  // trình duyệt sẽ chặn hết script của nó). Nên mọi trang dưới layout này đều vẽ động.
  await connection();
  // PX2: chế độ sáng / đêm đọc từ cookie ngay ở máy chủ (trang đã vẽ động vì nonce), nên không nháy và không cần script nội tuyến.
  const jar = await cookies();
  const cheDo = cheDoTuCookie(docCookieMay(jar, TEN_COOKIE));
  const daNhac = docCookieMay(jar, COOKIE_TRINH_DUYET) === "1";
  // NM16: chỉ để chọn chân trang; quyền đọc dữ liệu vẫn do từng trang và RLS quyết.
  const daVao = !!jar.get(COOKIE_PHIEN)?.value;
  const t = await getTranslations({ locale, namespace: "a11y" });
  // UI11: chỉ nhóm bản dịch client dùng ở mọi trang; trang cần thêm thì tự bọc <TinNhanKhach>.
  const messages = chonTinNhan(await getMessages({ locale }), NS_CHUNG);
  // UI13: nhãn đầu trang của mọi ngôn ngữ, để ô nhãn rộng bằng nhau khi đổi VI / EN (ChuCoDinh).
  messages.navMoiNgonNgu = Object.fromEntries(
    await Promise.all(LOCALES.map(async (l) => [l, (await getMessages({ locale: l })).nav] as const)),
  );
  return (
    <html data-scroll-behavior="smooth" lang={locale} className={bvp.variable} data-theme={cheDo} suppressHydrationWarning>
      <head>
        <meta name="theme-color" content={MAU_THANH[cheDo]} />
      </head>
      <body>
        <GiuCheDo />
        <DangMo />
        <NextIntlClientProvider messages={messages}>
          <GiuNgonNgu />
          <a href="#main" className="skip-link">
            {t.giu("skip")}
          </a>
          {!daNhac && <CanhTrinhDuyet locale={locale} />}
          <SiteHeader />
          <main id="main">{children}</main>
          <PhanHoiVui />
          <SiteFooter gon={daVao} />
          <PhanTich />
          <BangDongYCookie />
          <DangKyOffline />
          <SuKienVao />
          <BaoDangXuLy />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
