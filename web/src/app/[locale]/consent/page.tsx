import NutGui from "@/components/ui/NutGui";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import DraftBanner from "@/components/DraftBanner";
import { Link, redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { layPhien } from "@/lib/auth/phien";
import { thieuDongY, truyVanDongY, PHIEN_BAN_DIEU_KHOAN } from "@/lib/dong_y/phien_ban";
import { privateMetadata } from "@/lib/seo";
import { dongYAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/consent");
}

/** A5: trang đồng ý điều khoản và quyền riêng tư, hiện một lần sau khi đăng nhập (và lại khi văn bản đổi phiên bản). */
export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await getLocale();
  const { loi } = await searchParams;
  const loc = locale as Locale;
  const p = await layPhien();
  if ("loi" in p) return redirect({ href: "/sign-in", locale: loc });
  const co = await p.rest.select<{ kind: string; version: string }>("consent", truyVanDongY(p.uid));
  if (co.ok && thieuDongY(co.data ?? []).length === 0) return redirect({ href: "/sign-in", locale: loc });
  const t = await getTranslations({ locale, namespace: "dongY" });
  const diem = t.raw("diem") as string[];
  return (
    <div className="wrap page auth-page is-wide">
      <DraftBanner />
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      <ul className="consent-points">
        {diem.map((_, i) => (<li key={i}>{t.giuRaw(`diem.${i}`)}</li>))}
      </ul>
      <p>
        {t.giu("docDayDu", {
          terms: (c) => <Link href="/terms">{c}</Link>,
          privacy: (c) => <Link href="/privacy">{c}</Link>,
        })}
      </p>
      {(loi === "chua_tick" || loi === "khong_luu_duoc") && (
        <p className="note" role="alert">{t.giu(`loi.${loi}`)}</p>
      )}
      <form action={dongYAction} className="consent-form">
        <input type="hidden" name="locale" value={locale} />
        <label className="check">
          <input type="checkbox" name="dong_y" value="1" required />
          <span>{t.giu("tick")}</span>
        </label>
        <NutGui className="btn btn-primary">{t.giu("nut")}</NutGui>
        <p className="muted small">{t.giu("phienBan", { v: PHIEN_BAN_DIEU_KHOAN })}</p>
      </form>
    </div>
  );
}
