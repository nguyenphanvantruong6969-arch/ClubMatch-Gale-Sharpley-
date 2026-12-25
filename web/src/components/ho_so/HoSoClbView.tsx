import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import {
  noiHoSoAction, suaBanGiaoAction, tachHoSoAction, themBanGiaoAction, xoaBanGiaoAction,
} from "@/app/[locale]/t/[org]/ho-so-clb/actions";
import XoaCoXacNhan from "@/components/hoc_ky/XoaCoXacNhan";
import { GHI_CHU_MAX, NHAN_O, O_GHI_CHU, type GhiChu, type HoSo } from "@/lib/phan_bo/ho_so";
import HangClb from "./HangClb";
import { phanTram } from "@/lib/phan_bo/tinh_hinh";

/** Số ghi chú hiện đủ; cũ hơn thì gấp thành hàng. */
const SO_GHI_MO = 2;

/** QL2: lịch sử theo học kỳ và ghi chú bàn giao của một CLB; dùng chung cho admin (`ve="a"`) và giáo viên (`ve="t"`). */
export default async function HoSoClbView({ locale, org, term, ve, d }: {
  locale: string; org: string; term: string; ve: "a" | "t"; d: HoSo;
}) {
  const t = await getTranslations({ locale, namespace: "hocKy" });
  const tt = (k: string, v?: Record<string, string | number>) => t(`hoSo.${k}` as never, v as never);
  const an: Record<string, string> = { locale, org, term, club: d.clb.id, ve };
  const truong = Object.entries(an).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", { dateStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const o = (dau: string, g?: GhiChu) => O_GHI_CHU.map((k) => (
    <div className="field" key={k}>
      <label htmlFor={`${dau}-${k}`}>{tt(NHAN_O[k])}</label>
      <textarea id={`${dau}-${k}`} name={k} rows={3} maxLength={GHI_CHU_MAX} defaultValue={g?.[k] ?? ""} />
    </div>
  ));

  const noiDung = (g: GhiChu) => (
    <>
      <p className="hang-phu num">{g.tac_gia && <span>{g.tac_gia} </span>}<span>{fmt.format(new Date(g.created_at))}</span></p>
      <dl className="ghi-o">
        {O_GHI_CHU.filter((k) => g[k]).map((k) => (
          <div key={k}><dt>{tt(NHAN_O[k])}</dt><dd className="giu-dong">{g[k]}</dd></div>
        ))}
      </dl>
      {g.duoc_sua && (
        <details className="gy-mo ghi-sua">
          <summary>{tt("sua")}</summary>
          <form action={suaBanGiaoAction} className="form-grid">
            {truong}<input type="hidden" name="id" value={g.id} />
            {o(g.id, g)}
            <p className="hint">{tt("nhac")}</p>
            <div className="row-actions"><NutGui className="btn btn-secondary">{tt("luuSua")}</NutGui></div>
          </form>
          <XoaCoXacNhan action={xoaBanGiaoAction} an={{ ...an, id: g.id }}
            nhan={{ xoa: tt("xoa"), xacNhan: tt("xacNhanXoa"), huy: tt("huy"), cauHoi: tt("cauHoiXoa") }} />
        </details>
      )}
    </>
  );

  const coKhaoSatAn = d.ky.some((k) => k.so_em !== null && !k.khao_sat);

  return (
    <>
      <section className="section" aria-labelledby="hs-ghi">
        <h2 id="hs-ghi">{tt("ghiChu")}</h2>
        {d.ghi_chu.length === 0 ? <p>{tt("chuaCoGhiChu")}</p> : (
          <>
            <ul className="hang-ds luoi-the">
              {d.ghi_chu.slice(0, SO_GHI_MO).map((g) => (
                <li key={g.id} className="ghi">
                  <h3 className="hang-ten">{g.ky}</h3>
                  {noiDung(g)}
                </li>
              ))}
            </ul>
            {d.ghi_chu.length > SO_GHI_MO && (
              <div className="hang-gap-ds ds-rong">
                {d.ghi_chu.slice(SO_GHI_MO).map((g) => (
                  <details key={g.id} className="hang-gap hang-muc">
                    <summary><span>{g.ky}</span><span className="hang-gap-tt">{g.tac_gia}</span></summary>
                    <div className="hang-gap-than ghi">{noiDung(g)}</div>
                  </details>
                ))}
              </div>
            )}
          </>
        )}
        {d.them_duoc && (
          <details className="gy-mo">
            <summary>{tt("themTieuDe")}</summary>
            <form action={themBanGiaoAction} className="form-grid">
              {truong}
              <p className="hint">{tt("nhac")}</p>
              {o("moi")}
              <div className="row-actions"><NutGui className="btn btn-primary">{tt("them")}</NutGui></div>
            </form>
          </details>
        )}
      </section>

      <section className="section" aria-labelledby="hs-ky">
        <h2 id="hs-ky">{tt("lichSu")}</h2>
        <ul className="hang-ds">
          {d.ky.map((k) => (
            <HangClb key={k.club_id} ten={k.term_name} tiLe={phanTram(k.ti_le)} nhanTiLe={tt("coMat")} trong={tt(k.so_em === null ? "chuaXep" : "chuaDiemDanh")}
              phu={[k.buoi, k.capacity !== null ? tt("sucChua", { n: k.capacity }) : t(`loai.${k.type}`),
                k.so_em !== null ? tt("hocSinh", { n: k.so_em }) : null, k.so_buoi ? tt("soBuoi", { n: k.so_buoi }) : null]}>
              {(k.name !== d.clb.name || k.khao_sat) && (
                <>
                  {k.name !== d.clb.name && <p className="small">{tt("tenKhiDo", { ten: k.name })}</p>}
                  {k.khao_sat && <p className="small">{tt("khaoSat", { n: k.khao_sat.tra_loi, diem: k.khao_sat.diem_tb, lai: k.khao_sat.chon_lai[0] })}</p>}
                </>
              )}
            </HangClb>
          ))}
        </ul>
        {coKhaoSatAn && <p className="hint">{tt("khaoSatAn")}</p>}
      </section>

      {d.la_admin && (
        <section className="section" aria-label={tt("noiTieuDe")}>
          <details className="gy-mo">
            <summary>{tt("noiTieuDe")}</summary>
            <div className="ghi-noi">
              <p>{tt("noiMoTa")}</p>
              {d.ung_vien.length === 0 ? <p>{tt("khongCoUngVien")}</p> : (
                <form action={noiHoSoAction} className="form-grid">
                  {truong}
                  <div className="field">
                    <label htmlFor="goc_id">{tt("chonHoSo")}</label>
                    <select id="goc_id" name="goc_id" required>
                      {d.ung_vien.map((u) => <option key={u.goc_id} value={u.goc_id}>{u.name} ({u.ky})</option>)}
                    </select>
                  </div>
                  <div className="row-actions"><NutGui className="btn btn-secondary">{tt("noi")}</NutGui></div>
                </form>
              )}
              {d.ky.length > 1 && (
                <div className="row-actions">
                  <XoaCoXacNhan action={tachHoSoAction} an={an}
                    nhan={{ xoa: tt("tach"), xacNhan: tt("xacNhanTach"), huy: tt("huy"), cauHoi: tt("cauHoiTach") }} />
                </div>
              )}
            </div>
          </details>
        </section>
      )}
    </>
  );
}
