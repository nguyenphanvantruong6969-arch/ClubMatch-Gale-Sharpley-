import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import ThongBao from "@/components/hoc_ky/ThongBao";
import OMaMoi from "@/components/thanh_vien/OMaMoi";
import { layPhien } from "@/lib/auth/phien";
import { privateMetadata } from "@/lib/seo";
import { chuanHoaMaMoi } from "@/lib/thanh_vien/du_lieu";
import { nhoMaRoiDangNhap, thamGiaAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/join");
}

/** A7: tham gia trường bằng mã mời (gõ tay hoặc quét QR, liên kết `?ma=`). */
export default async function Page({ searchParams }: {
  searchParams: Promise<{ ma?: string; loi?: string; trang_thai?: string }>;
}) {
  const locale = await getLocale();
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "thamGia" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const ma = chuanHoaMaMoi(sp.ma ?? "") ?? "";
  const p = await layPhien();
  const daDangNhap = !("loi" in p);
  const loi = sp.loi && /^[a-z_]{1,60}$/.test(sp.loi) ? (th.has(`loi.${sp.loi}` as never) ? th(`loi.${sp.loi}` as never) : th("loi.loi_chung")) : null;
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      {sp.trang_thai === "cho" && <ThongBao loai="ok" tieuDe={t.giu("choDuyet")} />}
      {loi && <ThongBao loai="err" tieuDe={loi} />}
      <form action={daDangNhap ? thamGiaAction : nhoMaRoiDangNhap} className="consent-form">
        <input type="hidden" name="locale" value={locale} />
        <OMaMoi nhan={t.giu("ma")} goiY={t.giu("maHint")} nut={daDangNhap ? t.giu("nut") : t.giu("nutDangNhap")} macDinh={ma}
          chu={{ dem: t.raw("dem") as string, du: t("du"), kyTuLa: t("kyTuLa"), thua: t("thua") }} />
      </form>
    </div>
  );
}
