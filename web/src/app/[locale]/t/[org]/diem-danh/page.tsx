import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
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
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const tc = await getTranslations({ locale, namespace: "congTab" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return khong;
  const ds = await docDanhSachHocKy(p.rest, o.data.id);
  const hk = (ds.data ?? []).find((x) => moChoGiaiDoan(x.phase));
  const r = hk ? await docClbDiemDanh(p.rest, hk.id) : null;
  return (
    <div className="wrap page portal">
      <PortalTabs nhanVung={tc("label")} muc={tabGiaoVien(locale, org, "diemDanh", (k) => tc.giu(k), true)} />
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
      </div>
      {!hk || !r ? <ThongBao loai="info" tieuDe={t.giu("chuaMo")} />
        : !r.ok || !r.data ? <p>{t.giu("khongCoClb")}</p>
          : <DsClbDiemDanh locale={locale} clb={r.data.clb} href={(id) => hrefCong(locale, `/t/${org}/diem-danh/${id}`)}
            hoSo={{ href: (id) => hrefCong(locale, `/t/${org}/ho-so-clb/${id}`), nhan: h.giu("hoSo.moHoSo"), nhanDayDu: (ten) => h("hoSo.hoSoCua", { ten }) }} />}
      {hk && r?.ok && (
        <section className="section" aria-labelledby="viec-khac">
          <h2 id="viec-khac">{t.giu("viecKhac")}</h2>
          <ul className="notice-list lien-ket-ds">
            <li className="notice-item"><LienKet className="cham" href={hrefCong(locale, `/t/${org}/thong-bao-clb`)}>{t.giu("thongBaoClb.tieuDe")}</LienKet></li>
            <li className="notice-item"><LienKet className="cham" href={hrefCong(locale, `/t/${org}/su-kien`)}>{h.giu("suKien.tieuDe")}</LienKet></li>
            <li className="notice-item">
              <a className="cham" href={`/api/lich/${hk.id}?lang=${locale === "en" ? "en" : "vi"}`} download>{t.giu("lich.tai")}</a>
              <span className="muted">{t.giu("lich.moTa")}</span>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
