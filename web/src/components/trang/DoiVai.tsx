import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import { headers } from "next/headers";
import { PATHNAMES } from "@/i18n/routes";
import { currentUser } from "@/lib/auth/session";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { vaiKhac } from "@/lib/portal/vai";

/** LG3: người có nhiều vai chuyển cổng ở đây. Một vai thì không hiện gì; đọc lỗi cũng không chặn trang. */
export default async function DoiVai({ locale }: { locale: string }) {
  let ds: ReturnType<typeof vaiKhac> = [];
  try {
    const [user, h] = await Promise.all([currentUser(), headers()]);
    const [vai, org] = (h.get("x-duong") ?? "").replace(/^\/en(?=\/)/, "").split("/").filter(Boolean);
    ds = user ? vaiKhac(user.memberships, vai === "s" || vai === "t" || vai === "a" ? `/${vai}/${org}` : "/parent") : [];
  } catch {
    return null;
  }
  if (!ds.length) return null;
  const t = await getTranslations({ locale, namespace: "doiVai" });
  return (
    <nav className="wrap no-print row-actions doi-vai" aria-label={t("nhan")}>
      {ds.map((x) => (
        <LienKet key={x.duong} className="cham" href={x.duong === "/parent" ? hrefCong(locale, PATHNAMES["/parent"][locale as "vi" | "en"]) : hrefCong(locale, x.duong)}>
          {t.giu(x.vai)}{x.kemTruong ? ` (${x.org})` : ""}
        </LienKet>
      ))}
    </nav>
  );
}
