import { getTranslations, setRequestLocale } from "next-intl/server";
import LienKetHocSinh from "@/components/cong_cu_clb/LienKetHocSinh";
import DangKyForm from "@/components/dang_ky/DangKyForm";
import TinNhanKhach from "@/components/TinNhanKhach";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import ThongBao from "@/components/hoc_ky/ThongBao";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docTrangDangKy } from "@/lib/dang_ky/du_lieu";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { bayGio, docDanhSachHs } from "@/lib/lam_bai/du_lieu";
import { gomViecCanLam } from "@/lib/viec_can_lam/tong_hop";
import { docKhaoSatCuaToi, GIAI_DOAN_KHAO_SAT } from "@/lib/phan_bo/khao_sat";
import ClbCuaBan from "@/components/hoc_sinh/ClbCuaBan";
import { laSauCongBo } from "@/lib/hoc_sinh/trang_chu";
import ViecCanLam from "@/components/viec_can_lam/ViecCanLam";
import { privateMetadata } from "@/lib/seo";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { tabHocSinh } from "@/lib/portal/tab_cong";
import { hrefTuKiem } from "@/lib/phan_bo/tu_kiem";
import { docXemTruoc, gopXemTruoc } from "@/lib/xem_truoc/du_lieu";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return privateMetadata(locale, "/s/[org]");
}

/** Trang học sinh: đăng ký khi học kỳ đang mở (OPEN); sau công bố là "Câu lạc bộ của bạn" (TH1); giai đoạn khác nói rõ đang ở đâu. */
export default async function Page({ params }: { params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  await requirePortal(locale as Locale, "/s/[org]", org);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const td = await getTranslations({ locale, namespace: "dangKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const tc = await getTranslations({ locale, namespace: "congTab" });
  const tabs = <PortalTabs nhanVung={tc("label")} muc={tabHocSinh(locale, org, "dangKy", (k) => tc(k as never))} />;
  if (!SLUG.test(org)) return <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  const [r, xt] = await Promise.all([docTrangDangKy(p.rest, o.data.id, laSauCongBo), docXemTruoc(p.rest, o.data.id)]);
  const tx = await getTranslations({ locale, namespace: "xemTruoc" });
  const hrefXem = hrefCong(locale, `/s/${org}/cau-lac-bo`);
  /** XT1: nhà trường đã bật xem trước cho một học kỳ chưa mở. Học sinh chưa đọc được học kỳ đó nên trang này có thể đang nói về kỳ cũ. */
  const xemSom = xt?.bat && xt.term.phase === "PRECHECK" ? (
    <>
      <p>{tx("xemGoiY")}</p>
      <p><a className="btn btn-primary" href={hrefXem}>{tx("xem")}</a></p>
    </>
  ) : null;
  if (!r.ok) return <TrangCan tabs={tabs} tieuDe={td("title")} noiDung={moTaLoi(tt, r.errors[0], (k) => t.has(k as never))} />;
  if (!r.data) {
    if (!xemSom) return <TrangCan tabs={tabs} tieuDe={td("title")} noiDung={td("chuaCoHocKy")} />;
    return (
      <div className="wrap page portal">
        {tabs}
        <div className="page-head">
          <p className="eyebrow">{o.data.name}</p>
          <h1>{td("title")}</h1>
        </div>
        {xemSom}
      </div>
    );
  }
  const d = r.data;
  if (laSauCongBo(d.hocKy.phase)) {
    const ks = GIAI_DOAN_KHAO_SAT.includes(d.hocKy.phase) ? await docKhaoSatCuaToi(p.rest, d.hocKy.id) : null;
    return (
      <div className="wrap page portal">
        {tabs}
        <div className="page-head">
          <p className="eyebrow">{o.data.name}, {d.hocKy.name}</p>
          <h1>{tt("clbCuaBan.tieuDe")}</h1>
        </div>
        <ClbCuaBan locale={locale} org={org} orgId={o.data.id} rest={p.rest} termId={d.hocKy.id} phase={d.hocKy.phase} khaoSat={ks?.ok ? ks.data : null} />
      </div>
    );
  }
  if (d.hocKy.phase !== "OPEN") {
    return (
      <div className="wrap page portal">
        {tabs}
        <div className="page-head">
          <p className="eyebrow">{o.data.name} · {d.hocKy.name}</p>
          <h1>{td("title")}</h1>
        </div>
        <ThongBao loai="info" tieuDe={td(`giaiDoan.${["SETUP", "PRECHECK"].includes(d.hocKy.phase) ? "chuaMo" : "daDong"}` as never)} />
        {d.trangThai === "submitted" && <p className="muted">{td("daNop")}</p>}
        {xemSom}
        <LienKetHocSinh locale={locale} org={org} orgId={o.data.id} rest={p.rest} />
      </div>
    );
  }
  const tv = await getTranslations({ locale, namespace: "viecCanLam" });
  const ds = await docDanhSachHs(p.rest);
  // GG1: không có thử thách thì việc duy nhất là chính phiếu ngay bên dưới, không dựng thêm một khung nhắc lại.
  const viec = ds.ok ? gomViecCanLam(d.trangThai, d.hocKy.closes_at, ds.data ?? [], bayGio()) : null;
  return (
    <div className="wrap page portal">
      {tabs}
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {d.hocKy.name}</p>
        <h1>{td("title")}</h1>
        <p className="lede">{td("lede")}</p>
      </div>
      {viec && viec.thuThach.length > 0 && (
        <ViecCanLam
          viec={viec}
          hrefDangKy="#dang-ky"
          hrefThuThach={(id) => hrefCong(locale, `/s/${org}/thu-thach/${id}`)}
          tx={(k, v) => tv(k as never, v as never)}
        />
      )}
      {!ds.ok && <ThongBao loai="err" tieuDe={moTaLoi(tt, ds.errors[0], (k) => t.has(k as never))} />}
      {xt?.bat && <p><a className="crumb" href={hrefXem}>{tx("xem")}</a></p>}
      <div id="dang-ky">
      <TinNhanKhach ns={NS_TRANG.dangKy}>
      <DangKyForm termId={d.hocKy.id} ngay={d.ngay} clb={gopXemTruoc(d.clb, xt?.term.id === d.hocKy.id ? xt : null)} ban={d.phieu} trangThaiDau={d.trangThai} choDau={d.cho} hanDong={d.hocKy.closes_at} />
      </TinNhanKhach>
      </div>
      <p className="muted">{td("camKetBocTham")} <a href={hrefTuKiem(locale, d.hocKy.id)}>{td("camKetXem")}</a></p>
    </div>
  );
}
