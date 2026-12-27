import { getLocale } from "next-intl/server";
import { redirect as chuyen } from "next/navigation";
import { useTranslations } from "@/i18n/dich";
import { Link, redirect } from "@/i18n/navigation";
import TinNhanKhach from "@/components/TinNhanKhach";
import XacNhan from "@/components/passkey/XacNhan";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { layToken } from "@/lib/auth/phien";
import { safeNextPath } from "@/lib/auth/safe-next";
import { nguCanhXacNhan } from "@/lib/passkey/phien";
import { docTrangThai } from "@/lib/passkey/xu_ly";
import { privateMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/confirm");
}

/** PK1: cổng bước hai. Không bị giữ thì đi tiếp ngay; bị giữ thì xác nhận bằng passkey hoặc mã khôi phục. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const locale = (await getLocale()) as Locale;
  if (!(await layToken())) return redirect({ href: "/sign-in", locale });
  const { ve } = await searchParams;
  const dich = safeNextPath(typeof ve === "string" ? ve : null, "/");
  const c = await nguCanhXacNhan();
  const t = c ? await docTrangThai(c) : null;
  if (t?.data && (!t.data.bat_buoc || t.data.da_xac_nhan)) chuyen(dich);
  return <Than coKhoa={t?.data ? t.data.khoa.length > 0 : null} ve={dich} />;
}

function Than({ coKhoa, ve }: { coKhoa: boolean | null; ve: string }) {
  const t = useTranslations("passkey");
  const ta = useTranslations("auth");
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("trang.tieuDe")}</h1>
        <p className="lede">{t.giu("trang.moTa")}</p>
      </div>
      {coKhoa === null && (
        <>
          <p className="field-error" role="alert">{t.giu("loiDoc")}</p>
          {/* Tải lại cả trang, không phải chuyển trang trong ứng dụng. */}
          <p><a href={`?ve=${encodeURIComponent(ve)}`} className="link-btn">{t.giu("trang.thuLai")}</a></p>
        </>
      )}
      {coKhoa === false && <p>{t.giu("trang.chuaCoKhoa")}</p>}
      {coKhoa && (
        <TinNhanKhach ns={NS_TRANG.passkey}>
          <XacNhan ve={ve} />
        </TinNhanKhach>
      )}
      <p><Link href="/sign-out" className="link-btn">{ta.giu("signOut")}</Link></p>
    </div>
  );
}
