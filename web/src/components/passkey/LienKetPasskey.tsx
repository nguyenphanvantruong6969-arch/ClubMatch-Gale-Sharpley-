import { getTranslations } from "@/i18n/dich_may_chu";
import { Link } from "@/i18n/navigation";
import { nguCanhPasskey } from "@/lib/passkey/phien";
import { docTrangThai } from "@/lib/passkey/xu_ly";

/** Liên kết sang trang passkey, chỉ cho cán bộ: học sinh và phụ huynh không thấy gì khác trước. */
export default async function LienKetPasskey() {
  const c = await nguCanhPasskey();
  const tt = c ? await docTrangThai(c) : null;
  if (!tt?.data?.can_bo) return null;
  const t = await getTranslations("passkey");
  return <p><Link href="/passkeys" className="link-btn">{t.giu("lienKet")}</Link></p>;
}
