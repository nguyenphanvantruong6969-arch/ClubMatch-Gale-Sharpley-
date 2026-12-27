import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import { ngonNguKia } from "@/i18n/giu_cho";
import ThongBao from "@/components/hoc_ky/ThongBao";
import OMaMoi from "@/components/thanh_vien/OMaMoi";
import QuenMaNho from "@/components/thanh_vien/QuenMaNho";
import { layPhien } from "@/lib/auth/phien";
import { privateMetadata } from "@/lib/seo";
import { chuanHoaMaMoi, docMaNho } from "@/lib/thanh_vien/du_lieu";
import { nhoMaRoiDangNhap, thamGiaAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/join");
}

/** A7: tham gia trường bằng mã mời (gõ tay, dán liên kết hoặc quét QR). */
export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await getLocale();
  const tho = await searchParams;
  // AV1 (ASVS 15.3.7): tham số lặp trên địa chỉ thành mảng; chỉ nhận giá trị đơn.
  const mot = (k: string) => (typeof tho[k] === "string" ? tho[k] : undefined);
  const sp = { loi: mot("loi"), trang_thai: mot("trang_thai") };
  const t = await getTranslations({ locale, namespace: "thamGia" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  // AV1: mã đã nhớ trước khi đăng nhập được điền sẵn; người dùng bấm nút để tham gia (POST).
  const maNho = chuanHoaMaMoi(docMaNho(await cookies()) ?? "");
  // AV1 (ASVS 14.2.1): không đọc mã từ chuỗi truy vấn. Liên kết để mã sau `#` (OMaMoi đọc ở trình duyệt).
  const ma = maNho ?? "";
  const p = await layPhien();
  const daDangNhap = !("loi" in p);
  const loi = sp.loi && /^[a-z_]{1,60}$/.test(sp.loi) ? th.giu(th.has(`loi.${sp.loi}` as never) ? `loi.${sp.loi}` as never : "loi.loi_chung") : null;
  const chuGo = (l: string) => { const x = t.o(l); return { dem: x.raw("dem") as string, du: x("du"), ky_tu_la: x("kyTuLa"), thua: x("thua") }; };
  return (
    <div className="wrap page auth-page">
      <div className="page-head">
        <h1>{t.giu("title")}</h1>
        <p className="lede">{t.giu("lede")}</p>
      </div>
      {sp.trang_thai === "cho" && <ThongBao loai="ok" tieuDe={t.giu("choDuyet")} />}
      {loi && <ThongBao loai="err" tieuDe={loi} />}
      {daDangNhap && maNho && <QuenMaNho />}
      <form action={daDangNhap ? thamGiaAction : nhoMaRoiDangNhap} className="consent-form">
        <input type="hidden" name="locale" value={locale} />
        <OMaMoi nhan={t.giu("ma")} goiY={t.giu("maHint")} nut={daDangNhap ? t.giu("nut") : t.giu("nutDangNhap")} macDinh={ma}
          nhac={daDangNhap && maNho ? t.giu("chuaThamGia") : undefined}
          chu={{ nay: chuGo(locale), kia: chuGo(ngonNguKia(locale)) }} />
      </form>
    </div>
  );
}
