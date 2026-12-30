import EmptyState from "@/components/ui/EmptyState";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import PortalTabs from "@/components/PortalTabs";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { docDanhSachHs } from "@/lib/lam_bai/du_lieu";
import { ngayGioVn } from "@/lib/viec_can_lam/tong_hop";
import { hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { tabHocSinh } from "@/lib/portal/tab_cong";
import { privateMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return privateMetadata(locale, "/s/[org]");
}

/** Danh sách thử thách của học sinh: chỉ các CLB Tuyển chọn em đã liệt kê (RLS lọc ở cơ sở dữ liệu). */
export default async function Page({ params }: { params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  await requirePortal(locale as Locale, "/s/[org]", org);
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const t = await getTranslations({ locale, namespace: "lamBai" });
  const tc = await getTranslations({ locale, namespace: "congTab" });
  if (!SLUG.test(org)) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const o = await docOrg(p.rest, org);
  if (!o.ok || !o.data) return <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  const ds = await docDanhSachHs(p.rest);
  // GG2: chỉ bài chưa nộp đầu tiên có nút; các hàng còn lại là chữ.
  const canLam = ds.ok ? (ds.data ?? []).find((x) => !x.luot?.submitted_at)?.thuThach.id : undefined;
  return (
    <div className="wrap page portal">
      <PortalTabs nhanVung={tc("label")} muc={tabHocSinh(locale, org, "thuThach", (k) => tc.giu(k))} />
      <div className="page-head">
        <h1>{t.giu("ds.title")}</h1>
        <p className="lede">{t.giu("ds.lede")}</p>
      </div>
      {!ds.ok && <ThongBao loai="err" tieuDe={h.ghep((hh) => moTaLoi(hh as never, ds.errors[0], (k) => h.has(k as never)))} />}
      {ds.ok && (ds.data ?? []).length === 0 && (
        <EmptyState tieuDe={t.giu("ds.chuaCo")} moTa={t.giu("ds.chuaCoMoTa")}
          hanhDong={<LienKet className="btn btn-secondary" href={hrefCong(locale, `/s/${org}`)}>{t.giu("ds.moDangKy")}</LienKet>} />
      )}
      {(ds.data ?? []).length > 0 && (
        <ul className="list-rows">
          {(ds.data ?? []).map(({ thuThach, clb, luot }) => (
            <li key={thuThach.id} className="list-row">
              <span>
                <strong>{clb}</strong>
                <span className="ten-phu">{t.ghep((t) => {
                  const bay = Date.now();
                  const moc = bay < Date.parse(thuThach.opens_at) ? t("ds.moLuc", { gio: ngayGioVn(thuThach.opens_at) })
                    : t(bay < Date.parse(thuThach.closes_at) ? "ds.moDen" : "ds.dongLuc", { gio: ngayGioVn(thuThach.closes_at) });
                  return `${moc}. ${luot?.submitted_at ? t("ds.daNop") : luot ? t("ds.dangLam") : t("ds.chuaLam")}.`;
                })}</span>
              </span>
              <LienKet className={thuThach.id === canLam ? "btn btn-secondary" : "link-btn"} href={hrefCong(locale, `/s/${org}/thu-thach/${thuThach.id}`)}>{luot?.submitted_at ? t.giu("ds.xem") : t.giu("ds.vao")}</LienKet>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
