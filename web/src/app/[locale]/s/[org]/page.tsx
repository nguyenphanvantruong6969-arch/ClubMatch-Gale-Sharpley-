import EmptyState from "@/components/ui/EmptyState";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import LienKetHocSinh from "@/components/cong_cu_clb/LienKetHocSinh";
import DangKyForm from "@/components/dang_ky/DangKyForm";
import TinNhanKhach from "@/components/TinNhanKhach";
import { NS_TRANG } from "@/i18n/tin_nhan_khach";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import ChangHocKy from "@/components/hoc_ky/ChangHocKy";
import ThongBao from "@/components/hoc_ky/ThongBao";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docTrangDangKy } from "@/lib/dang_ky/du_lieu";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { daQuaHan } from "@/lib/hoc_ky/han_dong";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { bayGio, docDanhSachHs } from "@/lib/lam_bai/du_lieu";
import { gomViecCanLam } from "@/lib/viec_can_lam/tong_hop";
import { docKhaoSatCuaToi, GIAI_DOAN_KHAO_SAT } from "@/lib/phan_bo/khao_sat";
import ClbCuaBan from "@/components/hoc_sinh/ClbCuaBan";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import { docViecBan } from "@/lib/phan_bo/cong_cu_clb";
import { laSauCongBo } from "@/lib/hoc_sinh/trang_chu";
import ViecCanLam from "@/components/viec_can_lam/ViecCanLam";
import { privateMetadata } from "@/lib/seo";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { tabHocSinh } from "@/lib/portal/tab_cong";
import { hrefTuKiem } from "@/lib/phan_bo/tu_kiem";
import { docXemTruoc, gopXemTruoc } from "@/lib/xem_truoc/du_lieu";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/** Gọi nhiều lần vẫn chỉ đọc một lần: chỗ gọi trước khởi động, chỗ gọi sau chờ cùng một kết quả. */
function motLan<T>(doc: () => Promise<T>): () => Promise<T> {
  let dang: Promise<T> | null = null;
  return () => (dang ??= doc());
}

/** Trang học sinh: đăng ký khi học kỳ đang mở (OPEN); sau công bố là "Câu lạc bộ của bạn" (TH1); giai đoạn khác nói rõ đang ở đâu. */
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  const toi = await requirePortal(locale as Locale, "/s/[org]", org);
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const td = await getTranslations({ locale, namespace: "dangKy" });
  const tt = t.long;
  const tc = await getTranslations({ locale, namespace: "congTab" });
  const tabs = <PortalTabs nhanVung={tc("label")} muc={tabHocSinh(locale, org, "dangKy", (k) => tc.giu(k))} />;
  if (!SLUG.test(org)) return <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  // LG12: những lần đọc không phụ thuộc nhau thì đi cùng lúc. Danh sách thử thách và tên chỉ cần khi cổng đang mở.
  void docViecBan(p.rest, o.data.id);
  const khiMo = motLan(() => Promise.all([
    docDanhSachHs(p.rest),
    p.rest.select<{ full_name: string | null }>("profile", `user_id=eq.${p.uid}&select=full_name&limit=1`),
  ]));
  const chiCanHocKy = (g: GiaiDoan) => {
    if (g === "OPEN") void khiMo();
    return laSauCongBo(g);
  };
  const [r, xt] = await Promise.all([docTrangDangKy(p.rest, o.data.id, chiCanHocKy, toi?.memberships?.find((m) => m.slug === org && m.role === "student")?.id), docXemTruoc(p.rest, o.data.id)]);
  const tx = await getTranslations({ locale, namespace: "xemTruoc" });
  const hrefXem = hrefCong(locale, `/s/${org}/cau-lac-bo`);
  /** XT1: nhà trường đã bật xem trước cho một học kỳ chưa mở. Học sinh chưa đọc được học kỳ đó nên trang này có thể đang nói về kỳ cũ. */
  const xemSom = xt?.bat && xt.term.phase === "PRECHECK" ? (
    <>
      <p>{tx.giu("xemGoiY")}</p>
      <p><LienKet className="btn btn-primary" href={hrefXem}>{tx.giu("xem")}</LienKet></p>
    </>
  ) : null;
  if (!r.ok) return <TrangCan tabs={tabs} tieuDe={td.giu("title")} noiDung={t.ghep((tt) => moTaLoi(tt as never, r.errors[0], (k) => t.has(k as never)))} />;
  if (!r.data) {
    return (
      <div className="wrap page portal">
        {tabs}
        <div className="page-head">
          <h1>{td.giu("title")}</h1>
        </div>
        {xemSom ?? <EmptyState tieuDe={td.giu("chuaCoHocKy")} moTa={td.giu("chuaCoHocKyMoTa")} />}
      </div>
    );
  }
  const d = r.data;
  if (laSauCongBo(d.hocKy.phase)) {
    const ks = GIAI_DOAN_KHAO_SAT.includes(d.hocKy.phase) ? await docKhaoSatCuaToi(p.rest, d.hocKy.id) : null;
    return (
      <div className="wrap page portal">
        {tabs}
        <ChangHocKy phase={d.hocKy.phase} t={t} vai="hocSinh" lop="tt-ben" />
        <div className="page-head">
          <h1>{tt.giu("clbCuaBan.tieuDe")}</h1>
        </div>
        <ClbCuaBan locale={locale} org={org} orgId={o.data.id} rest={p.rest} termId={d.hocKy.id} phase={d.hocKy.phase} khaoSat={ks?.ok ? ks.data : null} />
      </div>
    );
  }
  const quaHan = d.hocKy.phase === "OPEN" && daQuaHan(d.hocKy.closes_at, bayGio()); // LG1
  if (d.hocKy.phase !== "OPEN" || quaHan) {
    return (
      <div className="wrap page portal">
        {tabs}
        <ChangHocKy phase={d.hocKy.phase} t={t} vai="hocSinh" daNop={d.trangThai === "submitted"} lop="tt-ben" />
        <div className="page-head">
          <h1>{td.giu("title")}</h1>
        </div>
        <ThongBao loai="info" tieuDe={td.giu(`giaiDoan.${["SETUP", "PRECHECK"].includes(d.hocKy.phase) ? "chuaMo" : "daDong"}` as never)} />
        {d.trangThai === "submitted" && <p className="muted">{td.giu("daNopGon")}</p>}
        {xemSom}
        <LienKetHocSinh locale={locale} org={org} orgId={o.data.id} rest={p.rest} />
      </div>
    );
  }
  const tv = await getTranslations({ locale, namespace: "viecCanLam" });
  const [ds, hoSo] = await khiMo();
  // GG1: không có thử thách thì việc duy nhất là chính phiếu ngay bên dưới, không dựng thêm một khung nhắc lại.
  const viec = ds.ok ? gomViecCanLam(d.trangThai, d.hocKy.closes_at, ds.data ?? [], bayGio()) : null;
  // BT12: tên trên bản in của phiếu đã nộp.
  const phieuIn = [hoSo.ok ? hoSo.data?.[0]?.full_name : "", d.hocKy.name].filter(Boolean).join(" · ");
  return (
    <div className="wrap page portal">
      {tabs}
      <ChangHocKy phase={d.hocKy.phase} t={t} vai="hocSinh" daNop={d.trangThai === "submitted"} lop="tt-ben tt-an-hep" />
      <div className="page-head">
        <h1>{td.giu("title")}</h1>
      </div>
      {viec && viec.thuThach.length > 0 && (
        <ViecCanLam
          viec={viec}
          hrefDangKy="#dang-ky"
          hrefThuThach={(id) => hrefCong(locale, `/s/${org}/thu-thach/${id}`)}
          tx={tv.long}
        />
      )}
      {!ds.ok && <ThongBao loai="err" tieuDe={t.ghep((tt) => moTaLoi(tt as never, ds.errors[0], (k) => t.has(k as never)))} />}
      <div id="dang-ky">
      <TinNhanKhach ns={NS_TRANG.dangKy}>
      <DangKyForm termId={d.hocKy.id} ngay={d.ngay} clb={gopXemTruoc(d.clb, xt?.term.id === d.hocKy.id ? xt : null)} ban={d.phieu} trangThaiDau={d.trangThai} choDau={d.cho} hanDong={d.hocKy.closes_at} bayDau={bayGio()} nopLuc={d.nopLuc} phieuIn={phieuIn} />
      </TinNhanKhach>
      </div>
      {/* BT2: câu lạc bộ phải thấy ngay trên điện thoại, nên hai dòng phụ đứng sau phiếu. */}
      <p className="muted">{td.giu("lede")}</p>
      <LienKetHocSinh locale={locale} org={org} orgId={o.data.id} rest={p.rest} />
      {xt?.bat && <p><LienKet className="crumb" href={hrefXem}>{tx.giu("xem")}</LienKet></p>}
      <p className="muted">{td.doan((td) => <>{td("camKetBocTham")} <LienKet href={hrefTuKiem(locale, d.hocKy.id)}>{td("camKetXem")}</LienKet></>)}</p>
    </div>
  );
}
