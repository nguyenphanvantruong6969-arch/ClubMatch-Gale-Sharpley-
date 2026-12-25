import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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
  "khong_du_quyen", "khong_dang_nhap", "khong_ket_noi", "du_lieu_sai", "loi_chung", "chua_cau_hinh",
];

/** A7: nhập danh sách học sinh từ CSV, xem trước kèm lỗi từng dòng, rồi ghi một lần. */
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
  const n = (await getTranslations({ locale, namespace: "thanhVien.nhap" })).long;
  const chu: ChuNhap = {
    chonTep: n("chonTep"), dan: n("dan"), danHint: n("danHint"), doc: n("doc"), xemTruoc: n("xemTruoc"), nhap: t.raw("nhap.nhap") as string,
    dangXuLy: n("dangXuLy"), cot: n("cot"), dong: n("dong"), email: n("email"), ten: n("ten"), lop: n("lop"), ma: n("ma"), loi: n("loi"),
    tomTat: t.raw("nhap.tomTat") as string, khongLoi: n("khongLoi"), daNhap: t.raw("nhap.daNhap") as string,
    conLoi: t.raw("nhap.conLoi") as string, chiHien: t.raw("nhap.chiHien") as string,
    loiMa: Object.fromEntries(MA_LOI.map((m) => [m, (th.has(`loi.${m}` as never) ? th.raw(`loi.${m}` as never) : th.raw("loi.loi_chung" as never)) as string])),
  };
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/thanh-vien`)}>← {t.giu("title")}</LienKet>
      <div className="page-head">
        <h1>{n.giu("title")}</h1>
        <p className="lede">{n("lede")}</p>
      </div>
      <NhapDanhSach orgId={truong.id} chu={chu} hanhDong={nhapAction} />
    </div>
  );
}
