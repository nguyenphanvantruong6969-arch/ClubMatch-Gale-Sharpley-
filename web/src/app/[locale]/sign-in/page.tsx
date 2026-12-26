import { useTranslations } from "@/i18n/dich";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { redirect as nextRedirect } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { nhaDangBat } from "@/lib/auth/nha_cung_cap";
import { currentUser } from "@/lib/auth/session";
import { privateMetadata } from "@/lib/seo";
import SignInForm from "@/components/SignInForm";
import { Link } from "@/i18n/navigation";
import { layPhien } from "@/lib/auth/phien";
import { chuanHoaMaMoi, COOKIE_MA, thamGia } from "@/lib/thanh_vien/du_lieu";

/** Trang nào đã chuyển người chưa đăng nhập tới đây (`?tu=`). */
const DICH = { truong: "/register-school", "phu-huynh": "/parent" } as const;
type Tu = keyof typeof DICH;

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/sign-in");
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ auth_error?: string; tu?: string }>;
}) {
  const locale = await getLocale();
  const { auth_error, tu } = await searchParams;

  let user = await currentUser();
  // B9: mã mời đã nhớ (cookie) được dùng ngay cả khi người dùng đã có cổng; route xoá cookie rồi quay lại trang này.
  if (user && user.portal && chuanHoaMaMoi((await cookies()).get(COOKIE_MA)?.value ?? "")) {
    nextRedirect(`/api/moi/dung-ma?locale=${locale}`);
  }
  if (user && !user.portal) {
    // A7: vừa đăng nhập mà chưa thuộc trường nào. Có mã mời đang chờ (từ trang tham gia) thì quay lại đó;
    // không thì nhận danh sách trường đã nhập sẵn cho email này (nếu có) rồi đọc lại cổng.
    const ma = chuanHoaMaMoi((await cookies()).get(COOKIE_MA)?.value ?? "");
    if (ma) redirect({ href: { pathname: "/join", query: { ma } }, locale });
    const p = await layPhien();
    if (!("loi" in p)) {
      const r = await thamGia(p.rest, null);
      if (r.ok && (r.data?.vao ?? []).some((v) => v.status === "active")) user = await currentUser();
    }
  }
  const portal = user?.portal;
  if (portal) {
    redirect({ href: "org" in portal ? { pathname: portal.route, params: { org: portal.org } } : portal.route, locale });
  }
  return <Body locale={locale as Locale} signedInEmail={user?.email ?? null} loi={auth_error === "khac_cach" ? "khac_cach" : auth_error === "1" ? "chung" : null} coMicrosoft={nhaDangBat().includes("microsoft")} tu={tu && Object.hasOwn(DICH, tu) ? (tu as Tu) : null} />;
}

function Body({ locale, signedInEmail, loi, coMicrosoft, tu }: { locale: Locale; signedInEmail: string | null; loi: "chung" | "khac_cach" | null; coMicrosoft: boolean; tu: Tu | null }) {
  const t = useTranslations("auth");
  // Bị chuyển tới từ một trang cần đăng nhập thì quay lại đúng trang đó; không thì trang này đưa về cổng theo vai.
  const next = getPathname({ href: tu ? DICH[tu] : "/sign-in", locale });
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
        <p className="lede">{t.giu(coMicrosoft ? "ledeMicrosoft" : "lede")}</p>
      </div>
      {tu && !signedInEmail && <p role="status">{t.giu(`tu.${tu}`)}</p>}
      {signedInEmail ? (
        <>
          <p className="note" role="status">
            {t.giu("noSchool", { email: signedInEmail })}
          </p>
          <p className="row-actions">
            <Link href="/join" className="btn btn-primary">{t.giu("nhapMaMoi")}</Link>
            <Link href="/parent" className="link-btn">{t.giu("laPhuHuynh")}</Link>
            <Link href="/register-school" className="link-btn">{t.giu("dangKyTruong")}</Link>
          </p>
        </>
      ) : (
        <>
          <SignInForm next={next} siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null} loi={loi} coMicrosoft={coMicrosoft} />
          <p className="muted small auth-khac">{t.doan((t) => <>{t("coPhieuMa")} <Link href="/vao">{t("vaoBangMa")}</Link></>)}</p>
          <p className="muted small" hidden={tu === "truong"}>{t.doan((t) => <>{t("laQuanTri")} <Link href="/register-school">{t("dangKyTruong")}</Link></>)}</p>
        </>
      )}
    </div>
  );
}
