import ONgay from "@/components/bieu_mau/ONgay";
import LienKet from "@/components/LienKet";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import DsClbDiemDanh from "@/components/diem_danh/DsClbDiemDanh";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { docClbDiemDanh, NGAY_ISO } from "@/lib/phan_bo/diem_danh";
import { hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/** D6: admin xem điểm danh mọi CLB của học kỳ; CLB có em vắng nhiều được đánh dấu. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const khong = <TrangCan tieuDe={h.giu("khongTimThay.title")} noiDung={h.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  // LB4: chọn câu lạc bộ và ngày ngay ở đây rồi sang thẳng buổi đó (trang kia tự kiểm ngày và quyền).
  const sp = await searchParams;
  if (typeof sp.clb === "string" && UUID.test(sp.clb)) {
    redirect(`${hrefCong(locale, `/a/${org}/hoc-ky/${term}/diem-danh/${sp.clb}`)}${typeof sp.ngay === "string" && NGAY_ISO.test(sp.ngay) ? `?ngay=${sp.ngay}` : ""}`);
  }
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h.giu(`${p.loi}.title`)} noiDung={h.giu(`${p.loi}.body`)} />;
  const [o, hk] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !hk.ok || !hk.data || hk.data.org_id !== o.data.id) return khong;
  const r = await docClbDiemDanh(p.rest, term);
  if (!r.ok || !r.data) return <TrangCan tieuDe={t.giu("tieuDe")} noiDung={h.ghep((hh) => moTaLoi(hh as never, r.errors[0], (k) => h.has(k as never)))} />;
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.data.name}</LienKet>
      <div className="page-head">
        <h1>{t.giu("tieuDe")}</h1>
        <p className="lede">{t.giu("ledeAdmin")}</p>
      </div>
      {!moChoGiaiDoan(hk.data.phase) && <ThongBao loai="info" tieuDe={t.giu("ngoaiGiaiDoan")} />}
      {r.data.clb.length > 0 && (
        <form method="get" className="form-row">
          <span className="cap-o">
            <label htmlFor="mo-clb">{t.giu("cot.clb")}</label>
            <select id="mo-clb" name="clb">{r.data.clb.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </span>
          <span className="cap-o">
            <label htmlFor="mo-ngay">{t.giu("ngay")}</label>
            <ONgay id="mo-ngay" name="ngay" required />
          </span>
          <button className="btn btn-secondary" type="submit">{t.giu("moBuoi")}</button>
        </form>
      )}
      <DsClbDiemDanh locale={locale} clb={r.data.clb} href={(id) => hrefCong(locale, `/a/${org}/hoc-ky/${term}/diem-danh/${id}`)} />
    </div>
  );
}
