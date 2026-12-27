import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { useTranslations } from "@/i18n/dich";
import { getPathname, redirect } from "@/i18n/navigation";
import TinNhanKhach from "@/components/TinNhanKhach";
import Passkey, { type KhoaHien } from "@/components/passkey/Passkey";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import { ngayGio } from "@/i18n/ngay_gio";
import { layToken } from "@/lib/auth/phien";
import { passkeyBat } from "@/lib/passkey/cau_hinh";
import { nguCanhPasskey } from "@/lib/passkey/phien";
import { docTrangThai } from "@/lib/passkey/xu_ly";
import { privateMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/passkeys");
}

/** PK1: khoá passkey và mã khôi phục của chính mình. Chỉ cán bộ; khoá công khai không xuống trình duyệt. */
export default async function Page() {
  if (!passkeyBat()) notFound();
  const locale = (await getLocale()) as Locale;
  if (!(await layToken())) return redirect({ href: "/sign-in", locale });
  const c = await nguCanhPasskey();
  const t = c ? await docTrangThai(c) : null;
  if (t?.data && !t.data.can_bo) notFound();
  // Trường đã bật mà phiên chưa qua bước hai: trang xác nhận có cả ô nhập mã đăng ký cho người chưa có passkey.
  if (t?.data?.bat_buoc && !t.data.da_xac_nhan) return redirect({ href: { pathname: "/confirm", query: { ve: getPathname({ href: "/passkeys", locale }) } }, locale });
  const fmt = ngayGio(locale, { dateStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const khoa: KhoaHien[] | null = t?.data
    ? t.data.khoa.map((k) => ({ id: k.id, ten: k.ten, loai: k.loai, tu: fmt(k.tao_luc), dung: k.dung_luc ? fmt(k.dung_luc) : null }))
    : null;
  return <Than khoa={khoa} daXacNhan={t?.data?.da_xac_nhan ?? false} soMa={t?.data?.so_ma_con ?? 0} />;
}

function Than({ khoa, daXacNhan, soMa }: { khoa: KhoaHien[] | null; daXacNhan: boolean; soMa: number }) {
  const t = useTranslations("passkey");
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
        <p className="lede">{t.giu("moTa")}</p>
      </div>
      {khoa ? (
        <TinNhanKhach ns={NS_TRANG.passkey}>
          <Passkey khoa={khoa} daXacNhan={daXacNhan} soMa={soMa} />
        </TinNhanKhach>
      ) : (
        <p className="field-error" role="alert">{t.giu("loiDoc")}</p>
      )}
    </div>
  );
}
