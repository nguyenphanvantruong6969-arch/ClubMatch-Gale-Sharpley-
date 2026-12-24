import { getTranslations, setRequestLocale } from "next-intl/server";
import DsClbDiemDanh from "@/components/diem_danh/DsClbDiemDanh";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docDanhSachHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { docClbDiemDanh } from "@/lib/phan_bo/diem_danh";
import { tabGiaoVien } from "@/lib/portal/tab_cong";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/** D6: giáo viên CLB chọn CLB mình phụ trách để điểm danh (học kỳ đã công bố, chưa lưu trữ). */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const tc = await getTranslations({ locale, namespace: "congTab" });
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const hk = (ds.data ?? []).find((x) => moChoGiaiDoan(x.phase));
  const r = hk ? await docClbDiemDanh(p.rest, hk.id) : null;
  return (
    <div className="wrap page portal">
      <PortalTabs nhanVung={tc("label")} muc={tabGiaoVien(locale, org, "diemDanh", (k) => tc(k as never), true)} />
      <div className="page-head">
        <p className="eyebrow">{o.data.name}{hk ? `, ${hk.name}` : ""}</p>
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      {!hk || !r ? <ThongBao loai="info" tieuDe={t("chuaMo")} />
        : !r.ok || !r.data ? <p>{t("khongCoClb")}</p>
          : <DsClbDiemDanh locale={locale} clb={r.data.clb} href={(id) => hrefCong(locale, `/t/${org}/diem-danh/${id}`)}
            hoSo={{ href: (id) => hrefCong(locale, `/t/${org}/ho-so-clb/${id}`), nhan: h("hoSo.moHoSo"), nhanDayDu: (ten) => h("hoSo.hoSoCua", { ten }) }} />}
      {hk && r?.ok && (
        <section className="section" aria-labelledby="thong-bao-clb">
          <h2 id="thong-bao-clb">{t("thongBaoClb.tieuDe")}</h2>
          <p className="muted">{t("thongBaoClb.moTa")}</p>
          <p><a className="btn btn-secondary" href={hrefCong(locale, `/t/${org}/thong-bao-clb`)}>{t("thongBaoClb.nut")}</a></p>
        </section>
      )}
      {hk && r?.ok && (
        <section className="section" aria-labelledby="su-kien">
          <h2 id="su-kien">{h("suKien.tieuDe")}</h2>
          <p className="muted">{h("suKien.moTaMuc")}</p>
          <p><a className="btn btn-secondary" href={hrefCong(locale, `/t/${org}/su-kien`)}>{h("suKien.mo")}</a></p>
        </section>
      )}
      {hk && r?.ok && (
        <section className="section" aria-labelledby="lich">
          <h2 id="lich">{t("lich.tieuDe")}</h2>
          <p className="muted">{t("lich.moTa")}</p>
          <p><a className="btn btn-secondary" href={`/api/lich/${hk.id}?lang=${locale === "en" ? "en" : "vi"}`} download>{t("lich.tai")}</a></p>
        </section>
      )}
    </div>
  );
}
