import { ngayGio } from "@/i18n/ngay_gio";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import KhaoSatForm from "@/components/khao_sat/KhaoSatForm";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docHocKyKhaoSat, docKhaoSatCuaToi } from "@/lib/phan_bo/khao_sat";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/**
 * BS1: khảo sát tuần 3 của chính học sinh. Mỗi CLB em đang học một biểu mẫu nhỏ (hài lòng 1..5, có chọn lại không, nhận xét
 * tùy chọn). Câu trả lời sửa được khi cửa sổ còn mở. Ngoài cửa sổ chỉ nói rõ khi nào mở, không có biểu mẫu.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org } = await params;
  const locale = await getLocale();
  const flash = docFlash(await searchParams);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "bs1" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const loiChu = (l: { code: string; params: Record<string, string | number> }) =>
    t.ghep((t, ng) => t.has(`loi.${l.code}` as never) ? t(`loi.${l.code}` as never, l.params as never) : moTaLoi(h.o(ng) as never, l, (k) => h.has(k as never)));
  const ve = <LienKet className="crumb" href={hrefCong(locale, `/s/${org}`)}>← {t.giu("veCong")}</LienKet>;
  const hk = await docHocKyKhaoSat(p.rest, o.data.id);
  if (!hk.ok) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={loiChu(hk.errors[0])} />;
  const dau = (
    <div className="page-head">
      <h1>{t.giu("tieuDe")}</h1>
    </div>
  );
  if (!hk.data) return <div className="wrap page portal">{ve}{dau}<ThongBao loai="info" tieuDe={t.giu("chuaCongBo")} /></div>;
  const r = await docKhaoSatCuaToi(p.rest, hk.data.id);
  if (!r.ok || !r.data) return <div className="wrap page portal">{ve}{dau}<ThongBao loai="err" tieuDe={loiChu(r.errors[0])} /></div>;
  const d = r.data;
  const ngay = ngayGio(locale, { timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <div className="wrap page portal">
      {ve}
      {dau}
      {flash && ("ok" in flash
        ? <ThongBao loai="ok" tieuDe={t.giu("daGui")} />
        : <ThongBao loai="err" tieuDe={loiChu(flash.loi)} />)}
      <p className="lede">{t.giu("lede")}</p>
      {d.trang_thai === "chua_cong_bo" && <ThongBao loai="info" tieuDe={t.giu("chuaCongBo")} />}
      {d.trang_thai === "chua_mo" && <ThongBao loai="info" tieuDe={t.ghep((t, l) => t("chuaMo", { ngay: ngay(d.mo, l) }))} />}
      {d.trang_thai === "da_dong" && <ThongBao loai="info" tieuDe={t.ghep((t, l) => t("daDong", { ngay: ngay(d.dong, l) }))} />}
      {d.clb.length === 0 && d.trang_thai !== "chua_cong_bo" && <p className="muted">{t.giu("khongCoClb")}</p>}
      {d.trang_thai === "dang_mo" && (
        <>
          <p className="muted">{t.ghep((t, l) => t("hanDong", { ngay: ngay(d.dong, l) }))}</p>
          <div className="d-luoi">
          {d.clb.map((c) => (
            <KhaoSatForm key={c.club_id} chinh={c.club_id === (d.clb.find((x) => !x.da_tra_loi) ?? d.clb[0]).club_id} locale={locale} org={org} termId={hk.data!.id} clb={c}
              tx={{
                hoi: t.giu("cauHaiLong"), diem: [1, 2, 3, 4, 5].map((i) => t.giu(`diem.${i}`)),
                chonLai: t.giu("chonLai.hoi"), co: t.giu("chonLai.co"), khong: t.giu("chonLai.khong"),
                nhanXet: t.giu("nhanXet.nhan"), goiY: t.giu("nhanXet.goiY"), luu: t.giu(c.da_tra_loi ? "sua" : "gui"),
                daTraLoi: t.giu("daTraLoi"), tieuDeClb: t.giu("clb", { ten: c.ten }),
              }} />
          ))}
          </div>
          <p className="muted">{t.giu("riengTu")}</p>
        </>
      )}
    </div>
  );
}
