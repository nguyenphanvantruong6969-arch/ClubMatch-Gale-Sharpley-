import NutGui from "@/components/ui/NutGui";
import { cookies } from "next/headers";
import { getTranslations } from "@/i18n/dich_may_chu";
import { boQuaGan, ganGoogle } from "@/app/[locale]/vao/gan_actions";
import ThongBao from "@/components/hoc_ky/ThongBao";
import { Link } from "@/i18n/navigation";
import { COOKIE_GAN_LOI, COOKIE_GOI_Y_GAN, LOI_GAN, docCookieVao } from "@/lib/ma_ca_nhan/cookie";

/**
 * MD5: ngay sau lần đầu vào bằng một mã (cookie 1 giờ do /vao đặt), gợi ý KHÔNG bắt buộc: gắn Google để lần sau khỏi gõ
 * mã. Passkey chưa có vì Neon Auth của dự án chưa bật plugin passkey.
 */
export default async function GoiYGan({ locale, ve }: { locale: string; ve: string }) {
  const store = await cookies();
  const buoc = docCookieVao(store, COOKIE_GOI_Y_GAN);
  if (buoc !== "xong" && buoc !== "1") return null;
  const t = await getTranslations({ locale, namespace: "ganTaiKhoan" });
  if (buoc === "xong") {
    return <div className="wrap"><ThongBao loai="ok" tieuDe={<>{t.giu("daGan")} <Link href="/sessions">{t.giu("xemPhien")}</Link></>} /></div>;
  }
  const tl = await getTranslations({ locale, namespace: "hocKy.loi" });
  const loi = (LOI_GAN as readonly string[]).find((x) => x === docCookieVao(store, COOKIE_GAN_LOI));
  return (
    <aside className="wrap notice notice-info goi-y-gan" aria-labelledby="goi-y-gan-tieu-de">
      <p id="goi-y-gan-tieu-de">{t.doan((t) => <><strong>{t("tieuDe")}</strong> {t("moTa")}</>)}</p>
      {loi ? <ThongBao loai="err" tieuDe={<>{tl.giu(loi as never)}{loi === "gan_can_dang_nhap_lai" && <> <Link href="/sign-out">{t.giu("toiDangXuat")}</Link></>}</>} /> : null}
      <div className="row-actions">
        <form action={ganGoogle}>
          <input type="hidden" name="ve" value={ve} />
          <NutGui className="btn btn-secondary">{t.giu("ganGoogle")}</NutGui>
        </form>
        <form action={boQuaGan}>
          <input type="hidden" name="ve" value={ve} />
          <NutGui className="link-btn">{t.giu("deSau")}</NutGui>
        </form>
      </div>
    </aside>
  );
}
