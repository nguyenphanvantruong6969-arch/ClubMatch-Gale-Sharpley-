import { getTranslations, setRequestLocale } from "next-intl/server";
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

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/s/[org]");
}

/**
 * BS1: khảo sát tuần 3 của chính học sinh. Mỗi CLB em đang học một biểu mẫu nhỏ (hài lòng 1..5, có chọn lại không, nhận xét
 * tùy chọn). Câu trả lời sửa được khi cửa sổ còn mở. Ngoài cửa sổ chỉ nói rõ khi nào mở, không có biểu mẫu.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  const flash = docFlash(await searchParams);
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "bs1" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  if (!SLUG.test(org)) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  const loiChu = (l: { code: string; params: Record<string, string | number> }) =>
    t.has(`loi.${l.code}` as never) ? tt(`loi.${l.code}`, l.params) : moTaLoi(hh, l, (k) => h.has(k as never));
  const ve = <a className="crumb" href={hrefCong(locale, `/s/${org}`)}>← {t("veCong")}</a>;
  const hk = await docHocKyKhaoSat(p.rest, o.data.id);
  if (!hk.ok) return <TrangCan tieuDe={t("tieuDe")} noiDung={loiChu(hk.errors[0])} />;
  const dau = (
    <div className="page-head">
      <p className="eyebrow">{o.data.name}{hk.data ? ` · ${hk.data.name}` : ""}</p>
      <h1>{t("tieuDe")}</h1>
    </div>
  );
  if (!hk.data) return <div className="wrap page portal">{ve}{dau}<ThongBao loai="info" tieuDe={t("chuaCongBo")} /></div>;
  const r = await docKhaoSatCuaToi(p.rest, hk.data.id);
  if (!r.ok || !r.data) return <div className="wrap page portal">{ve}{dau}<ThongBao loai="err" tieuDe={loiChu(r.errors[0])} /></div>;
  const d = r.data;
  const ngay = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale === "vi" ? "vi-VN" : "en-GB", { timeZone: "Asia/Ho_Chi_Minh" }) : "");
  return (
    <div className="wrap page portal">
      {ve}
      {dau}
      {flash && ("ok" in flash
        ? <ThongBao loai="ok" tieuDe={t("daGui")} />
        : <ThongBao loai="err" tieuDe={loiChu(flash.loi)} />)}
      <p className="lede">{t("lede")}</p>
      {d.trang_thai === "chua_cong_bo" && <ThongBao loai="info" tieuDe={t("chuaCongBo")} />}
      {d.trang_thai === "chua_mo" && <ThongBao loai="info" tieuDe={t("chuaMo", { ngay: ngay(d.mo) })} />}
      {d.trang_thai === "da_dong" && <ThongBao loai="info" tieuDe={t("daDong", { ngay: ngay(d.dong) })} />}
      {d.clb.length === 0 && d.trang_thai !== "chua_cong_bo" && <p className="muted">{t("khongCoClb")}</p>}
      {d.trang_thai === "dang_mo" && (
        <>
          <p className="muted">{t("hanDong", { ngay: ngay(d.dong) })}</p>
          <div className="d-luoi">
          {d.clb.map((c) => (
            <KhaoSatForm key={c.club_id} chinh={c.club_id === (d.clb.find((x) => !x.da_tra_loi) ?? d.clb[0]).club_id} locale={locale} org={org} termId={hk.data!.id} clb={c}
              tx={{
                hoi: t("cauHaiLong"), diem: [1, 2, 3, 4, 5].map((i) => t(`diem.${i}` as never)),
                chonLai: t("chonLai.hoi"), co: t("chonLai.co"), khong: t("chonLai.khong"),
                nhanXet: t("nhanXet.nhan"), goiY: t("nhanXet.goiY"), luu: t(c.da_tra_loi ? "sua" : "gui"),
                daTraLoi: t("daTraLoi"), tieuDeClb: t("clb", { ten: c.ten }),
              }} />
          ))}
          </div>
          <p className="muted">{t("riengTu")}</p>
        </>
      )}
    </div>
  );
}
