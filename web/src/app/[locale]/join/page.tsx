import { getTranslations, setRequestLocale } from "next-intl/server";
import ThongBao from "@/components/hoc_ky/ThongBao";
import OMaMoi from "@/components/thanh_vien/OMaMoi";
import { layPhien } from "@/lib/auth/phien";
import { privateMetadata } from "@/lib/seo";
import { chuanHoaMaMoi } from "@/lib/thanh_vien/du_lieu";
import { nhoMaRoiDangNhap, thamGiaAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/join");
}

/** A7: tham gia trường bằng mã mời (gõ tay hoặc quét QR, liên kết `?ma=`). */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ ma?: string; loi?: string; trang_thai?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "thamGia" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const ma = chuanHoaMaMoi(sp.ma ?? "") ?? "";
  const p = await layPhien();
  const daDangNhap = !("loi" in p);
  const loi = sp.loi && /^[a-z_]{1,60}$/.test(sp.loi) ? (th.has(`loi.${sp.loi}` as never) ? th(`loi.${sp.loi}` as never) : th("loi.loi_chung")) : null;
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t("title")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      {sp.trang_thai === "cho" && <ThongBao loai="ok" tieuDe={t("choDuyet")} />}
      {loi && <ThongBao loai="err" tieuDe={loi} />}
      <form action={daDangNhap ? thamGiaAction : nhoMaRoiDangNhap} className="consent-form">
        <input type="hidden" name="locale" value={locale} />
        <OMaMoi nhan={t("ma")} goiY={t("maHint")} nut={daDangNhap ? t("nut") : t("nutDangNhap")} macDinh={ma}
          chu={{ dem: t.raw("dem") as string, du: t("du"), kyTuLa: t("kyTuLa"), thua: t("thua") }} />
      </form>
    </div>
  );
}
