import { ngayGio } from "@/i18n/ngay_gio";
import NutGui from "@/components/ui/NutGui";
import LienKet from "@/components/LienKet";
import { getTranslations } from "@/i18n/dich_may_chu";
import { dangThongBaoAction, xoaThongBaoAction } from "@/app/[locale]/t/[org]/thong-bao-clb/actions";
import { duyetNhapAction } from "@/app/[locale]/cong-cu-clb/actions";
import HangGap from "@/components/cong_cu_clb/HangGap";
import FlashView from "@/components/hoc_ky/Flash";
import ThongBao from "@/components/hoc_ky/ThongBao";
import type { Flash } from "@/lib/portal/dieu_huong";
import type { NhapThongBao } from "@/lib/phan_bo/cong_cu_clb";
import { moChoGiaiDoan } from "@/lib/phan_bo/danh_sach_cho";
import { NOI_DUNG_MAX, TIEU_DE_MAX, TOI_DA_24_GIO, type QuanLyClb } from "@/lib/thong_bao_clb/du_lieu";

/** NF2: gửi thông báo, xem "x/y đã xem", xoá; dùng chung cho cổng giáo viên và trang học kỳ của admin (`term` có thì là admin). */
export default async function QuanLyThongBaoClb({ locale, org, d, flash, ve, term, nhap = [] }: {
  locale: string; org: string; d: QuanLyClb; flash: Flash; ve: { href: string; nhan: React.ReactNode }; term?: string;
  /** QL4: nháp của ban cán sự đang chờ duyệt. */
  nhap?: NhapThongBao[];
}) {
  const t = await getTranslations({ locale, namespace: "thongBaoClb" });
  const h = await getTranslations({ locale, namespace: "hocKy" });
  const hh = h.long;
  const coMa = (k: string) => h.has(k as never);
  const club = d.clb.id;
  const mo = moChoGiaiDoan(d.term.phase);
  const fmt = ngayGio(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const an = (k: string, v: string) => <input type="hidden" name={k} value={v} />;
  const chung = <>{an("locale", locale)}{an("org", org)}{an("club", club)}{term ? an("term", term) : null}</>;

  const bieuMau = (
        <form action={dangThongBaoAction} className="form-grid">
          {chung}
          <div className="field">
            <label htmlFor="tieu_de">{t.giu("tieuDeNhan")}</label>
            <input id="tieu_de" name="tieu_de" type="text" placeholder={t("tieuDeViDu")} required maxLength={TIEU_DE_MAX} />
          </div>
          <div className="field">
            <label htmlFor="noi_dung">{t.giu("noiDungNhan")}</label>
            <textarea id="noi_dung" name="noi_dung" required maxLength={NOI_DUNG_MAX} rows={5} />
            <span className="hint">{t.giu("goiY", { n: TOI_DA_24_GIO })}</span>
          </div>
          <div className="row-actions">
            <NutGui className={nhap.length > 0 ? "btn btn-secondary" : "btn btn-primary"} disabled={d.clb.so_em === 0} aria-describedby={d.clb.so_em === 0 ? "chua-co-hs" : undefined}>{t.giu("gui", { n: d.clb.so_em })}</NutGui>
          </div>
          {d.clb.so_em === 0 && <p id="chua-co-hs" className="hint">{t.giu("chuaCoHocSinh")}</p>}
        </form>
  );

  return (
    <div className="wrap page portal">
      <LienKet className="crumb" href={ve.href}>← {ve.nhan}{term ? `, ${d.term.name}` : ""}</LienKet>
      <div className="page-head">
        <h1>{d.clb.name}</h1>
        <p className="lede">{t.giu("ledeClb", { n: d.clb.so_em })}</p>
      </div>
      <FlashView flash={flash} t={hh} coMa={coMa} />
      {!mo && <ThongBao loai="info" tieuDe={t.giu("chuaMo")} />}
      <div className="hai-cot">
        <div className="cot-chinh">
      {nhap.length > 0 && (
        <section className="section" aria-labelledby="tb-nhap">
          <h2 id="tb-nhap">{t.giu("nhapCho", { n: nhap.length })}</h2>
          <ul className="notice-list">
            {nhap.map((x, i) => (
              <li key={x.id} className="notice-item">
                <p className="muted">{t.giu("nhapCua", { ten: x.tac_gia ?? "" })}</p>
                <form action={duyetNhapAction} className="form-grid">
                  {chung}{an("nhap", x.id)}{an("trang", "thongBao")}{term ? an("ve", "a") : null}
                  {/* Nút mặc định bị tắt: bấm Enter trong ô tiêu đề không gửi nháp đang sửa dở cho cả câu lạc bộ. */}
                  <button type="submit" disabled hidden aria-hidden="true" />
                  <div className="field">
                    <label htmlFor={`td-${x.id}`}>{t.giu("tieuDeNhan")}</label>
                    <input id={`td-${x.id}`} name="tieu_de" type="text" required maxLength={TIEU_DE_MAX} defaultValue={x.tieu_de} />
                  </div>
                  <div className="field">
                    <label htmlFor={`nd-${x.id}`}>{t.giu("noiDungNhan")}</label>
                    <textarea id={`nd-${x.id}`} name="noi_dung" required maxLength={NOI_DUNG_MAX} rows={4} defaultValue={x.noi_dung} />
                  </div>
                  <div className="row-actions">
                    {mo && <NutGui className={i === 0 ? "btn btn-primary btn-hang" : "link-btn"} name="gui" value="1">{t.giu("gui", { n: d.clb.so_em })}</NutGui>}
                    <NutGui className="link-btn" name="gui" value="0" formNoValidate>{t.giu("boNhap")}</NutGui>
                  </div>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
          {mo && (nhap.length > 0 ? (
            <div className="hang-gap-ds">
              <HangGap nhom="tb" ten={t.giu("viet")}>
          {bieuMau}
              </HangGap>
            </div>
          ) : (
            <section className="section" aria-label={t("viet")}>
          {bieuMau}
            </section>
          ))}
        </div>
        <div className="cot-phu">
          <section className="section" aria-labelledby="tb-gui">
            <h2 id="tb-gui">{t.giu("daGui")}</h2>
            {d.thong_bao.length === 0 ? <p className="muted">{t.giu("chuaGui")}</p> : (
              <div className="hang-gap-ds">
                {d.thong_bao.map((x) => (
                  <details key={x.id} className="hang-gap hang-muc">
                    <summary>
                      <span>{x.tieu_de}</span>
                      <span className="hang-gap-tt">{t.ghep((t, l) => `${fmt(x.created_at, l)}, ${t("daXem", { xem: Math.min(x.da_xem, x.so_nhan), nhan: x.so_nhan })}`)}</span>
                    </summary>
                    <div className="hang-gap-than">
                      <p className="giu-dong">{x.noi_dung}</p>
                      {x.xoa_duoc && (
                        <form action={xoaThongBaoAction}>
                          {chung}{an("id", x.id)}
                          <NutGui className="link-btn">{t.giu("xoa")}</NutGui>
                        </form>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
