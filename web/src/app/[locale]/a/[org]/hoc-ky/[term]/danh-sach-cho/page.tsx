import { Fragment } from "react";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getLocale } from "next-intl/server";
import { getTranslations } from "@/i18n/dich_may_chu";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import { layPhien } from "@/lib/auth/phien";
import { docHocKy, docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { choTrong, docTongQuanCho, HAN_LOI_MOI_GIO, moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { moiTiepTheoAction } from "./actions";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import type { Locale } from "@/i18n/config";

export const dynamic = "force-dynamic";

/**
 * C6: mỗi CLB có giới hạn chỗ: sức chứa, đang giữ, lời mời đang chờ trả lời, đã nhận, còn trong danh sách chờ.
 * Hệ thống tự mời khi có chỗ trống; nút ở đây để mời ngay sau khi nhà trường tăng sức chứa.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org, term } = await params;
  const locale = await getLocale();
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = t.long;
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t.giu("khongTimThay.title")} noiDung={t.giu("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t.giu(`${p.loi}.title`)} noiDung={t.giu(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const ds = await docTongQuanCho(p.rest, term);
  if (!ds.ok) return <TrangCan tieuDe={t.giu("cho.tieuDe")} noiDung={t.ghep((tt) => moTaLoi(tt as never, ds.errors[0], coMa))} />;
  const clb = ds.data ?? [];
  const hk = h.data;
  const mo = moChoGiaiDoan(hk.phase);
  const flash = docFlash(await searchParams);
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.name}</LienKet>
      <div className="page-head">
        <h1>{t.giu("cho.tieuDe")}</h1>
        <p className="lede">{t.giu("cho.lede", { gio: HAN_LOI_MOI_GIO })}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} />
      {!mo && <ThongBao loai="info" tieuDe={t.giu("cho.ngoaiGiaiDoan")} />}
      {clb.length === 0 ? <p>{t.giu("cho.trong")}</p> : (
        <div className="table-wrap bang-cho" tabIndex={0}>
          <table className="progress-table">
            <caption className="visually-hidden">{t.giu("cho.tieuDe")}</caption>
            <thead>
              <tr>
                <th scope="col">{t.giu("cho.cot.clb")}</th>
                <th scope="col" className="cot-so an-hep">{t.giu("cho.cot.sucChua")}</th>
                <th scope="col" className="cot-so an-hep">{t.giu("cho.cot.dangGiu")}</th>
                <th scope="col" className="cot-so an-hep">{t.giu("cho.cot.moiMo")}</th>
                <th scope="col" className="cot-so an-hep">{t.giu("cho.cot.daNhan")}</th>
                <th scope="col" className="cot-so">{t.giu("cho.cot.conCho")}</th>
                <th scope="col" className="an-hep"><span className="visually-hidden">{t.giu("cho.cot.thaoTac")}</span></th>
              </tr>
            </thead>
            <tbody>
              {clb.map((c) => {
                const trong = choTrong(c);
                const viec = mo && trong > 0 && c.cho_xep > 0 ? (
                  <form action={moiTiepTheoAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="org" value={org} />
                    <input type="hidden" name="term" value={term} />
                    <input type="hidden" name="club" value={c.club_id} />
                    <NutGui className="link-btn">{t.giu("cho.moiTiep", { n: trong })}</NutGui>
                  </form>
                ) : <span className="muted">{trong > 0 ? t.giu("cho.hetNguoiCho") : t.giu("cho.du")}</span>;
                return (
                  <Fragment key={c.club_id}>
                    <tr className="co-phu-hep">
                      <th scope="row">{c.name}<span className="ten-phu chi-hep">{t.ghep((t) => ([["sucChua", c.capacity], ["dangGiu", c.dang_giu], ["moiMo", c.moi_mo], ["daNhan", c.da_nhan]] as const).map(([k, n]) => `${t(`cho.cot.${k}`)}: ${n ?? 0}`).join(", "))}</span></th>
                      <td className="cot-so an-hep">{c.capacity}</td>
                      <td className="cot-so an-hep">{c.dang_giu}</td>
                      <td className="cot-so an-hep">{c.moi_mo}</td>
                      <td className="cot-so an-hep">{c.da_nhan}</td>
                      <td className="cot-so">{c.cho_xep}</td>
                      <td className="an-hep">{viec}</td>
                    </tr>
                    {/* AU4 (LG13): màn hẹp thì câu trạng thái hay nút mời đứng cả hàng, không bóp tên câu lạc bộ. */}
                    <tr className="hang-hep"><td colSpan={2}>{viec}</td></tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
