import { getTranslations } from "next-intl/server";
import { dangThongBaoAction, xoaThongBaoAction } from "@/app/[locale]/t/[org]/thong-bao-clb/actions";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import type { Flash } from "@/lib/portal/dieu_huong";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { NOI_DUNG_MAX, TIEU_DE_MAX, TOI_DA_24_GIO, type QuanLyClb } from "@/lib/thong_bao_clb/du_lieu";

/** NF2: gửi thông báo, xem "x/y đã xem", xoá; dùng chung cho cổng giáo viên và trang học kỳ của admin (`term` có thì là admin). */
export default async function QuanLyThongBaoClb({ locale, org, tenTruong, d, flash, ve, term }: {
  locale: string; org: string; tenTruong: string; d: QuanLyClb; flash: Flash; ve: { href: string; nhan: string }; term?: string;
}) {
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = (k: string, v?: Record<string, string | number>) => h(k as never, v as never);
  const coMa = (k: string) => h.has(k as never);
  const club = d.clb.id;
  const mo = moChoGiaiDoan(d.term.phase);
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const an = (k: string, v: string) => <input type="hidden" name={k} value={v} />;
  const chung = <>{an("locale", locale)}{an("org", org)}{an("club", club)}{term ? an("term", term) : null}</>;

  return (
    <div className="wrap page portal">
      <a className="crumb" href={ve.href}>← {ve.nhan}</a>
      <div className="page-head">
        <p className="eyebrow">{tenTruong} · {d.term.name}</p>
        <h1>{d.clb.name}</h1>
        <p className="lede">{t("ledeClb", { n: d.clb.so_em })}</p>
      </div>
      <FlashView flash={flash} t={hh} coMa={coMa} nhanGiaiDoan={(g) => hh(`giaiDoan.${g}`)} />
      {!mo ? <ThongBao loai="info" tieuDe={t("chuaMo")} /> : (
        <form action={dangThongBaoAction} className="form-grid">
          {chung}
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
              {x.xoa_duoc && (
                <form action={xoaThongBaoAction} className="notice-actions">
                  {chung}{an("id", x.id)}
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
