import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import { ngonNguKia, type Dich } from "@/i18n/giu_cho";
import TrangCan from "@/components/hoc_ky/TrangCan";
import NhapDanhSach, { type ChuNhap } from "@/components/thanh_vien/NhapDanhSach";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { nhapAction } from "../actions";

export const dynamic = "force-dynamic";

const MA_LOI = [
  "email_sai", "ten_qua_dai", "lop_sai", "ma_hoc_sinh_sai", "trung_email_trong_tep", "trung_ma_trong_tep", "ma_da_dung",
  "thieu_email_va_ma", "vai_tro_sai",
  "dong_sai", "tep_trong", "thieu_cot_email", "danh_sach_qua_dai", "danh_sach_trong", "danh_sach_co_loi",
  "khong_du_quyen", "can_buoc_hai", "khong_dang_nhap", "khong_ket_noi", "du_lieu_sai", "loi_chung", "chua_cau_hinh",
];

/** A7: nhập danh sách học sinh từ CSV, xem trước kèm lỗi từng dòng, rồi ghi một lần. */
type Bo = Pick<Dich, "raw" | "has"> & ((khoa: string) => string);

export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "thanhVien" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={th.giu("khongTimThay.title")} noiDung={th.giu("khongTimThay.body")} />;
  await requirePortal(locale as Locale, "/a/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th.giu(`${p.loi}.title`)} noiDung={th.giu(`${p.loi}.body`)} />;
  const o = await p.rest.select<{ id: string; name: string }>("organization", `slug=eq.${org}&select=id,name&limit=1`);
  const truong = o.ok ? o.data?.[0] : undefined;
  if (!truong) return <TrangCan tieuDe={th.giu("khongTimThay.title")} noiDung={th.giu("khongTimThay.body")} />;
  const nhap = (await getTranslations({ locale, namespace: "thanhVien.nhap" })).long;
  const taoChu = (n: Bo, th: Bo): ChuNhap => ({
    chonTep: n("chonTep"), dan: n("dan"), danHint: n("danHint"), doc: n("doc"), xemTruoc: n("xemTruoc"), nhap: n.raw("nhap") as string,
    dangXuLy: n("dangXuLy"), chuaCoGi: n("chuaCoGi"), cot: n("cot"), dong: n("dong"), email: n("email"), ten: n("ten"), lop: n("lop"), ma: n("ma"), loi: n("loi"),
    tomTat: n.raw("tomTat") as string, khongLoi: n("khongLoi"), daNhap: n.raw("daNhap") as string,
    conLoi: n.raw("conLoi") as string, chiHien: n.raw("chiHien") as string,
    loiMa: Object.fromEntries(MA_LOI.map((m) => [m, (th.has(`loi.${m}`) ? th.raw(`loi.${m}`) : th.raw("loi.loi_chung")) as string])),
  });
  const kia = ngonNguKia(locale);
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/thanh-vien`)}>← {t.giu("title")}</LienKet>
      <div className="page-head">
        <h1>{nhap.giu("title")}</h1>
        <p className="lede">{nhap.giu("lede")}</p>
      </div>
      <NhapDanhSach orgId={truong.id} chu={taoChu(nhap, th.long)} kia={taoChu(nhap.o(kia), th.long.o(kia))} hanhDong={nhapAction} />
    </div>
  );
}
