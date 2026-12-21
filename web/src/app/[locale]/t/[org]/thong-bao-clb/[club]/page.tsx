import { getTranslations, setRequestLocale } from "next-intl/server";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import TrangCan from "@/components/hoc_ky/TrangCan";
import type { Locale } from "@/i18n/config";
import { requirePortal } from "@/lib/auth/guard";
import { layPhien } from "@/lib/auth/phien";
import { docOrg } from "@/lib/hoc_ky/du_lieu";
import { moTaLoi } from "@/lib/hoc_ky/loi";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { docFlash, hrefCong, SLUG, UUID } from "@/lib/portal/dieu_huong";
import { docQuanLy, NOI_DUNG_MAX, TIEU_DE_MAX, TOI_DA_24_GIO } from "@/lib/thong_bao_clb/du_lieu";
import { dangThongBaoAction, xoaThongBaoAction } from "../actions";

export const dynamic = "force-dynamic";

/** NF2: gửi thông báo một chiều cho mọi em đang giữ chỗ ở CLB; xem bao nhiêu em đã xem; xoá thông báo của mình. */
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; org: string; club: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, org, club } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const coMa = (k: string) => h.has(k as never);
  const khong = <TrangCan tieuDe={h("khongTimThay.title")} noiDung={h("khongTimThay.body")} />;
  if (!SLUG.test(org) || !UUID.test(club)) return khong;
  await requirePortal(locale as Locale, "/t/[org]", org);
  const p = await layPhien();
  if ("loi" in p) return <TrangCan tieuDe={h(`${p.loi}.title`)} noiDung={h(`${p.loi}.body`)} />;
  const [o, r] = await Promise.all([docOrg(p.rest, org), docQuanLy(p.rest, club)]);
  if (!o.ok || !o.data) return khong;
  if (!r.ok || !r.data) return <TrangCan tieuDe={t("tieuDe")} noiDung={moTaLoi(hh, r.errors[0] ?? { code: "loi_chung", params: {} }, coMa)} />;
  const d = r.data;
  const mo = moChoGiaiDoan(d.term.phase);
  const flash = docFlash(await searchParams);
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const an = (k: string, v: string) => <input type="hidden" name={k} value={v} />;
  return (
    <div className="wrap page portal">
      <a className="crumb" href={hrefCong(locale, `/t/${org}/thong-bao-clb`)}>← {t("veDs")}</a>
      <div className="page-head">
        <p className="eyebrow">{o.data.name} · {d.term.name}</p>
        <h1>{d.clb.name}</h1>
        <p className="lede">{t("ledeClb", { n: d.clb.so_em })}</p>
      </div>
      <FlashView flash={flash} t={hh} coMa={coMa} nhanGiaiDoan={(g) => hh(`giaiDoan.${g}`)} />
      {!mo ? <ThongBao loai="info" tieuDe={t("chuaMo")} /> : (
        <form action={dangThongBaoAction} className="form-grid">
          {an("locale", locale)}{an("org", org)}{an("club", club)}
          <div className="field">
            <label htmlFor="tieu_de">{t("tieuDeNhan")}</label>
            <input id="tieu_de" name="tieu_de" type="text" required maxLength={TIEU_DE_MAX} />
          </div>
          <div className="field">
            <label htmlFor="noi_dung">{t("noiDungNhan")}</label>
            <textarea id="noi_dung" name="noi_dung" required maxLength={NOI_DUNG_MAX} rows={5} />
            <span className="hint">{t("goiY", { n: TOI_DA_24_GIO })}</span>
          </div>
          <div className="row-actions">
            <button className="btn btn-primary btn-small" type="submit" disabled={d.clb.so_em === 0}>{t("gui", { n: d.clb.so_em })}</button>
          </div>
        </form>
      )}
      <h2>{t("daGui")}</h2>
      {d.thong_bao.length === 0 ? <p className="muted">{t("chuaGui")}</p> : (
        <ul className="notice-list">
          {d.thong_bao.map((x) => (
            <li key={x.id} className="notice-item">
              <p className="notice-text"><strong>{x.tieu_de}</strong></p>
              <p className="giu-dong">{x.noi_dung}</p>
              <p className="notice-meta muted">
                <time dateTime={x.created_at}>{fmt.format(new Date(x.created_at))}</time>
                {" · "}{t("daXem", { xem: Math.min(x.da_xem, x.so_nhan), nhan: x.so_nhan })}
              </p>
              {x.cua_toi && (
                <form action={xoaThongBaoAction} className="notice-actions">
                  {an("locale", locale)}{an("org", org)}{an("club", club)}{an("id", x.id)}
                  <button className="btn btn-secondary btn-small" type="submit">{t("xoa")}</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
