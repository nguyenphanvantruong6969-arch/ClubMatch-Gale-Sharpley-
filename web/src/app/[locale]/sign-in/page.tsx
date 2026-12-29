import { useTranslations } from "@/i18n/dich";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { nhaDangBat } from "@/lib/auth/nha_cung_cap";
import { currentUser } from "@/lib/auth/session";
import { privateMetadata } from "@/lib/seo";
import SignInForm from "@/components/SignInForm";
import NhanDanhSach from "@/components/auth/NhanDanhSach";
import ChuCoDinh from "@/components/ChuCoDinh";
import PortalTabs from "@/components/PortalTabs";
import { Link } from "@/i18n/navigation";
import { chuanHoaMaMoi, docMaNho } from "@/lib/thanh_vien/du_lieu";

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
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await getLocale();
  const sp = await searchParams;
  const { auth_error, da_nhan } = sp;
  const tu = typeof sp.tu === "string" ? sp.tu : undefined;

  const user = await currentUser();
  // PK1: phiên chưa qua bước hai thì CSDL chưa cho đọc trường nào; đừng báo "chưa thuộc trường".
  if (user?.canBuocHai) redirect({ href: "/confirm", locale });
  // B9 + AV1: còn mã mời đã nhớ thì sang trang Tham gia (trang đó điền sẵn và bỏ cookie), kể cả khi đã có cổng.
  if (user && chuanHoaMaMoi(docMaNho(await cookies()) ?? "")) redirect({ href: "/join", locale });
  const portal = user?.portal;
  if (portal) {
    redirect({ href: "org" in portal ? { pathname: portal.route, params: { org: portal.org } } : portal.route, locale });
  }
  const dangKy = sp.che === "dang-ky";
  // A7 + AV1: chưa thuộc trường nào thì gửi biểu mẫu nhận danh sách (POST), mỗi lần đăng nhập một lượt.
  return <Body nhan={!!user && da_nhan !== "1"} locale={locale as Locale} signedInEmail={user?.email ?? null} loi={auth_error === "khac_cach" ? "khac_cach" : auth_error === "1" ? "chung" : null} coMicrosoft={nhaDangBat().includes("microsoft")} tu={tu && Object.hasOwn(DICH, tu) ? (tu as Tu) : null} dangKy={dangKy} />;
}

function Body({ nhan, locale, signedInEmail, loi, coMicrosoft, tu, dangKy }: { nhan: boolean; locale: Locale; signedInEmail: string | null; loi: "chung" | "khac_cach" | null; coMicrosoft: boolean; tu: Tu | null; dangKy: boolean }) {
  const t = useTranslations("auth");
  // Bị chuyển tới từ một trang cần đăng nhập thì quay lại đúng trang đó; không thì trang này đưa về cổng theo vai.
  const next = getPathname({ href: tu ? DICH[tu] : "/sign-in", locale });
  // TD3: chưa đăng nhập thì có hai mục Đăng nhập / Đăng ký. Cùng một biểu mẫu: tài khoản được tạo ở lần xác nhận đầu tiên.
  const moi = dangKy && !signedInEmail;
  return (
    <div className="wrap page auth-page">
      {!signedInEmail && (
        <PortalTabs nhanVung={t("title")} muc={[
          { href: getPathname({ href: "/sign-in", locale }), nhan: <ChuCoDinh khoa="signIn" />, hienTai: !moi },
          { href: `${getPathname({ href: "/sign-in", locale })}?che=dang-ky`, nhan: <ChuCoDinh khoa="signUp" />, hienTai: moi },
        ]} />
      )}
      <div className="page-head">
        <h1>{t.giu(moi ? "moi.title" : "title")}</h1>
        <p className="lede">{t.giu(moi ? "moi.lede" : coMicrosoft ? "ledeMicrosoft" : "lede")}</p>
      </div>
      {tu && !signedInEmail && <p role="status">{t.giu(`tu.${tu}`)}</p>}
      {signedInEmail ? (
        <>
          {nhan ? (
            <p className="note cho-tim" role="status">
              <span className="khi-co-js">{t.giu("nhanDanhSach.dang")}</span>
              <span className="khi-khong-js">{t.giu("noSchool", { email: signedInEmail })}</span>
            </p>
          ) : (
            <p className="note" role="status">{t.giu("noSchool", { email: signedInEmail })}</p>
          )}
          <p className="row-actions">
            <Link href="/join" className="btn btn-primary">{t.giu("nhapMaMoi")}</Link>
            <Link href="/parent" className="link-btn">{t.giu("laPhuHuynh")}</Link>
            <Link href="/register-school" className="link-btn">{t.giu("dangKyTruong")}</Link>
          </p>
          {/* Đặt cuối trang: biểu mẫu mất đi sau lượt gửi thì không nút nào phải dời chỗ. */}
          {nhan && <NhanDanhSach locale={locale} />}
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
