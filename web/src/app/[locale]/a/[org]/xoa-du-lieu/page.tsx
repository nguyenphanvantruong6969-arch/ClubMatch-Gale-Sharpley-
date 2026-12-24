import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getTranslations, setRequestLocale } from "next-intl/server";
import HangGap from "@/components/cong_cu_clb/HangGap";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { dsYeuCauXoa, soNgayCon, TOI_DA_LY_DO } from "@/lib/luu_giu/yeu_cau_xoa";
import { docFlash, hrefCong, SLUG } from "@/lib/portal/dieu_huong";
import { huyYeuCauXoaAction, yeuCauXoaAction } from "./actions";

export const dynamic = "force-dynamic";

/** LT2: yêu cầu xoá dữ liệu một học sinh. Ẩn ngay, xoá hẳn sau 30 ngày, huỷ được trong 30 ngày. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "xoaDuLieu" });
  const th = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => th(k as never, v as never);
  const coMa = (k: string) => th.has(k as never);
  const khong = <TrangCan tieuDe={th("khongTimThay.title")} noiDung={th("khongTimThay.body")} />;
  if (!SLUG.test(org)) return khong;
  await requirePortal(locale as Locale, "/a/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={th(`${p.loi}.title`)} noiDung={th(`${p.loi}.body`)} />;
  const o = await p.rest.select<{ id: string; name: string }>("organization", `slug=eq.${org}&select=id,name&limit=1`);
  const truong = o.ok ? o.data?.[0] : undefined;
  if (!truong) return khong;
  const ds = await dsYeuCauXoa(p.rest, truong.id);
  const flash = docFlash(await searchParams);
  const ngay = (s: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));
  const an = (extra?: Record<string, string>) => (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="orgId" value={truong.id} />
      {Object.entries(extra ?? {}).map(([k, v]) => (<input key={k} type="hidden" name={k} value={v} />))}
    </>
  );
  const cho = ds.ok ? (ds.data ?? []).filter((y) => y.trang_thai === "cho") : [];
  const xong = ds.ok ? (ds.data ?? []).filter((y) => y.trang_thai !== "cho") : [];
  const taoMoi = (
    <section className="section" aria-labelledby="moi">
        <h2 id="moi">{t("taoTieuDe")}</h2>
        <ul className="muted">
          <li>{t("buoc1")}</li>
          <li>{t("buoc2")}</li>
          <li>{t("buoc3")}</li>
        </ul>
        <form action={yeuCauXoaAction} className="form-grid">
          {an()}
          <div className="field">
            <label htmlFor="ma_hs">{t("maHs")}</label>
            <input id="ma_hs" type="text" name="ma_hs" required maxLength={64} pattern="[A-Za-z0-9._\-]{1,64}" autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="xac_nhan">{t("xacNhan")}</label>
            <input id="xac_nhan" type="text" name="xac_nhan" required maxLength={64} autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="ly_do">{t("lyDo")}</label>
            <textarea id="ly_do" name="ly_do" maxLength={TOI_DA_LY_DO} rows={2} />
          </div>
          <p><NutGui className="btn btn-primary">{t("gui")}</NutGui></p>
        </form>
    </section>
  );
  const daXuLy = xong.length > 0 && (
    <div className="hang-gap-ds">
      <HangGap nhom="xoa" ten={t("xongTieuDe")} tinhTrang={String(Math.min(xong.length, 50))}>
        <ul className="list-rows">
          {xong.slice(0, 50).map((y) => (
            <li key={y.id} className="list-row">
              <span className="muted">{t(`trangThai.${y.trang_thai}`)}, {ngay(y.tao_luc)}</span>
            </li>
          ))}
        </ul>
      </HangGap>
    </div>
  );
  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={hrefCong(locale, `/a/${org}`)}>← {t("quayLai")}</LienKet>
      <div className="page-head">
        <h1>{t("tieuDe")}</h1>
        <p className="lede">{t("lede")}</p>
      </div>
      <FlashView flash={flash} t={tt} coMa={coMa} nhanGiaiDoan={(g) => th(`giaiDoanTrongCau.${g}` as never)} />

      {!ds.ok && <ThongBao loai="err" tieuDe={moTaLoi(tt, ds.errors[0], coMa)} />}
      {cho.length > 0 ? (
        <div className="hai-cot">
          <div className="cot-chinh">
            <section className="section" aria-labelledby="cho">
              <h2 id="cho">{t("choTieuDe", { n: cho.length })}</h2>
              <ul className="list-rows">
                {cho.map((y) => (
                  <li key={y.id} className="list-row">
                    <span>
                      <strong>{y.ten || y.ma_hs || t("khongTen")}</strong>{" "}
                      <span className="muted">{[y.ma_hs, y.lop, t(`vai.${y.vai}`)].filter(Boolean).join(", ")}</span>
                      <br />{t("conNgay", { n: soNgayCon(y.xoa_luc), ngay: ngay(y.xoa_luc) })}
                      {y.ly_do ? <><br /><span className="muted">{y.ly_do}</span></> : null}
                    </span>
                    <span className="row-actions">
                      <form action={huyYeuCauXoaAction}>{an({ id: y.id })}<NutGui className="link-btn">{t("huy")}</NutGui></form>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            {daXuLy}
          </div>
          <div className="cot-phu">{taoMoi}</div>
        </div>
      ) : (
        <>
          {taoMoi}
          {ds.ok && <p className="muted">{t("choRong")}</p>}
          {daXuLy}
        </>
      )}
    </div>
  );
}
