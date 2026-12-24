import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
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
  params: Promise<{ locale: string; org: string; term: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, term } = await params;
  setRequestLocale(locale);
  await chanChuaDongY(locale as Locale); // PX29: chưa đồng ý thì không đọc và không gửi dữ liệu
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const coMa = (k: string) => t.has(k as never);
  const khong = <TrangCan tieuDe={t("khongTimThay.title")} noiDung={t("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(term)) return khong;
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={t(`${p.loi}.title`)} noiDung={t(`${p.loi}.body`)} />;
  const [o, h] = await Promise.all([docOrg(p.rest, org), docHocKy(p.rest, term)]);
  if (!o.ok || !o.data || !h.ok || !h.data || h.data.org_id !== o.data.id) return khong;
  const ds = await docTongQuanCho(p.rest, term);
  if (!ds.ok) return <TrangCan tieuDe={t("cho.tieuDe")} noiDung={moTaLoi(tt, ds.errors[0], coMa)} />;
  const clb = ds.data ?? [];
  const hk = h.data;
  const mo = moChoGiaiDoan(hk.phase);
  const flash = docFlash(await searchParams);
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}/hoc-ky/${term}/phan-bo`)}>← {hk.name}</LienKet>
      <div className="page-head">
        <h1>{t("cho.tieuDe")}</h1>
        <p className="lede">{t("cho.lede", { gio: HAN_LOI_MOI_GIO })}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} nhanGiaiDoan={(g) => tt(`giaiDoanTrongCau.${g}`)} />
      {!mo && <ThongBao loai="info" tieuDe={t("cho.ngoaiGiaiDoan")} />}
      {clb.length === 0 ? <p>{t("cho.trong")}</p> : (
        <div className="table-wrap">
          <table className="progress-table">
            <caption className="visually-hidden">{t("cho.tieuDe")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("cho.cot.clb")}</th>
                <th scope="col" className="cot-so">{t("cho.cot.sucChua")}</th>
                <th scope="col" className="cot-so">{t("cho.cot.dangGiu")}</th>
                <th scope="col" className="cot-so">{t("cho.cot.moiMo")}</th>
                <th scope="col" className="cot-so">{t("cho.cot.daNhan")}</th>
                <th scope="col" className="cot-so">{t("cho.cot.conCho")}</th>
                <th scope="col"><span className="visually-hidden">{t("cho.cot.thaoTac")}</span></th>
              </tr>
            </thead>
            <tbody>
              {clb.map((c) => {
                const trong = choTrong(c);
                return (
                  <tr key={c.club_id}>
                    <th scope="row">{c.name}</th>
                    <td className="cot-so">{c.capacity}</td>
                    <td className="cot-so">{c.dang_giu}</td>
                    <td className="cot-so">{c.moi_mo}</td>
                    <td className="cot-so">{c.da_nhan}</td>
                    <td className="cot-so">{c.cho_xep}</td>
                    <td>
                      {mo && trong > 0 && c.cho_xep > 0 ? (
                        <form action={moiTiepTheoAction}>
                          <input type="hidden" name="locale" value={locale} />
                          <input type="hidden" name="org" value={org} />
                          <input type="hidden" name="term" value={term} />
                          <input type="hidden" name="club" value={c.club_id} />
                          <NutGui className="link-btn">{t("cho.moiTiep", { n: trong })}</NutGui>
                        </form>
                      ) : <span className="muted">{trong > 0 ? t("cho.hetNguoiCho") : t("cho.du")}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
