import ONgay from "@/components/bieu_mau/ONgay";
import NutGui from "@/components/ui/NutGui";
import { DO_KHO, type CoCau, type LoaiThuThach } from "@/lib/thu_thach/ngan_hang";
import { oTuNgayGio } from "@/lib/thu_thach/form";
import type { ThuThach } from "@/lib/thu_thach/du_lieu";
import type { Dich } from "@/i18n/giu_cho";
import MoKhiSai from "./MoKhiSai";

export interface CoSo { clubId: string; locale: string; org: string }

export const GIA_TRI_MAC_DINH: Pick<ThuThach, "kind" | "title" | "duration_sec" | "per_question_sec" | "pass_mark" | "mix" | "first_session_check" | "fast_threshold_ms"> = {
  kind: "QUIZ", title: "", duration_sec: 600, per_question_sec: 60, pass_mark: 5, mix: { easy: 4, medium: 4, hard: 2 }, first_session_check: false, fast_threshold_ms: 3000,
};

/** Cài đặt thử thách: tạo mới (`gia` = null) hoặc sửa. Máy chủ kiểm lại mọi trường; `khoa` = đã có lượt làm hoặc hết giai đoạn sửa. */
export default function CaiDatForm({ t, action, co, gia, khoa, diemDatGoiY }: {
  t: Dich; action: (f: FormData) => void | Promise<void>; co: CoSo; gia: ThuThach | null; khoa: boolean; diemDatGoiY?: number;
}) {
  const g = gia ?? { ...GIA_TRI_MAC_DINH, pass_mark: diemDatGoiY ?? GIA_TRI_MAC_DINH.pass_mark, opens_at: "", closes_at: "", id: "", club_id: co.clubId };
  const kind: LoaiThuThach = g.kind;
  const mix: CoCau = g.mix;
  return (
    <form action={action} className="form-grid">
      <input type="hidden" name="clubId" value={co.clubId} />
      <input type="hidden" name="locale" value={co.locale} />
      <input type="hidden" name="org" value={co.org} />
      {gia && <input type="hidden" name="challengeId" value={gia.id} />}
      {gia ? <input type="hidden" name="kind" value={kind} /> : (
        <fieldset className="field">
          <legend>{t.giu("cd.loai")}</legend>
          <div className="radio-row">
            {(["QUIZ", "MEDIA"] as const).map((k) => (
              <label key={k}><input type="radio" name="kind" value={k} defaultChecked={k === kind} required />{t.giu(`loaiThuThach.${k}`)}</label>
            ))}
          </div>
          <span className="hint">{t.giu("cd.loaiHint")}</span>
        </fieldset>
      )}
      <div className="field">
        <label htmlFor="cd-title">{t.giu("cd.ten")}</label>
        <input id="cd-title" name="title" type="text" placeholder={t("cd.tenViDu")} defaultValue={g.title} maxLength={200} disabled={khoa} />
      </div>
      <div className="field">
        <label htmlFor="cd-phut">{t.giu("cd.phut")}</label>
        <input id="cd-phut" name="phut" type="number" className="be-so" min={0.5} max={120} step={0.5} inputMode="decimal" defaultValue={g.duration_sec / 60} disabled={khoa} required />
      </div>
      <div className="field">
        <label htmlFor="cd-moicau">{t.giu("cd.moiCau")}</label>
        <input id="cd-moicau" name="moiCau" type="number" className="be-so" min={5} max={3600} step={1} inputMode="numeric" defaultValue={g.per_question_sec} disabled={khoa} required />
        <span className="hint">{t.giu("cd.moiCauHint")}</span>
      </div>
      <div className="field">
        <label htmlFor="cd-diemdat">{t.giu("cd.diemDat")}</label>
        <input id="cd-diemdat" name="diemDat" type="number" className="be-so" min={0} max={10} step={1} inputMode="numeric" defaultValue={g.pass_mark} disabled={khoa} required />
        <span className="hint">{t.giu("cd.diemDatHint")}</span>
      </div>
      <div className="o-ngan">
        <div className="field">
          <label htmlFor="cd-mo">{t.giu("cd.mo")}</label>
          <ONgay id="cd-mo" name="mo" gio defaultValue={oTuNgayGio(g.opens_at)} disabled={khoa && !gia} required />
        </div>
        <div className="field">
          <label htmlFor="cd-dong">{t.giu("cd.dong")}</label>
          <ONgay id="cd-dong" name="dong" gio defaultValue={oTuNgayGio(g.closes_at)} required />
          <span className="hint">{t.giu("cd.gioVn")}</span>
        </div>
      </div>
      <MoKhiSai ten={t.giu("cd.nangCao")}>
        {kind === "QUIZ" && (
          <fieldset className="field">
            <legend>{t.giu("cd.coCau")}</legend>
            <div className="radio-row">
              {DO_KHO.map((d) => {
                const ten = { easy: "mixDe", medium: "mixVua", hard: "mixKho" }[d];
                return (
                  <label key={d}>{t.giu(`doKho.${d}`)}
                    <input name={ten} type="number" className="be-so" min={0} max={100} step={1} inputMode="numeric" defaultValue={mix[d]} disabled={khoa} required aria-label={t(`doKho.${d}`)} />
                  </label>
                );
              })}
            </div>
            <span className="hint">{t.giu("cd.coCauHint")}</span>
          </fieldset>
        )}
        <fieldset className="field">
          <legend>{t.giu("cd.buoiDau")}</legend>
          <div className="radio-row">
            <label><input type="radio" name="buoiDau" value="co" defaultChecked={g.first_session_check} disabled={khoa} />{t.giu("chung.co")}</label>
            <label><input type="radio" name="buoiDau" value="khong" defaultChecked={!g.first_session_check} disabled={khoa} />{t.giu("chung.khong")}</label>
          </div>
          <span className="hint">{t.giu("cd.buoiDauHint")}</span>
        </fieldset>
        {kind === "QUIZ" && (
          <div className="field">
            <label htmlFor="cd-nhanh">{t.giu("cd.nguongNhanh")}</label>
            <input id="cd-nhanh" name="nguongNhanh" type="number" className="be-so" min={0} max={600} step={0.5} inputMode="decimal" defaultValue={g.fast_threshold_ms === null ? "" : g.fast_threshold_ms / 1000} disabled={khoa} />
            <span className="hint">{t.giu("cd.nguongNhanhHint")}</span>
          </div>
        )}
      </MoKhiSai>
      <div className="row-actions">
        <NutGui className={gia ? "btn btn-secondary" : "btn btn-primary"}>{gia ? t.giu("cd.luu") : t.giu("cd.tao")}</NutGui>
      </div>
    </form>
  );
}
