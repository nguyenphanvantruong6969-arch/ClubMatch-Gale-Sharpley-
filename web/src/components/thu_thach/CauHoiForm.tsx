import NutGui from "@/components/ui/NutGui";
import { DO_KHO, TOI_DA_DAP_AN, type CauHoi, type LoaiThuThach } from "@/lib/thu_thach/ngan_hang";
import type { Dich } from "@/i18n/giu_cho";
import type { CoSo } from "./CaiDatForm";
import MoKhiSai from "./MoKhiSai";

/**
 * Thêm hoặc sửa MỘT câu hỏi. Trắc nghiệm: 2 đến 6 lựa chọn, đúng MỘT đáp án đúng (nút chọn). Điền số: đáp số và sai số.
 * Câu có `id` đang sửa: đáp án đúng điền sẵn khi máy chủ đọc được (không thì giáo viên chọn lại).
 */
export default function CauHoiForm({ t, action, co, challengeId, loai, cau, khoa, hau }: {
  t: Dich; action: (f: FormData) => void | Promise<void>; co: CoSo; challengeId: string; loai: LoaiThuThach; cau?: CauHoi; khoa: boolean; hau: string;
}) {
  const kind = cau?.kind ?? (loai === "MEDIA" ? "upload" : "mcq");
  const opts = [...(cau?.options ?? []), ...Array(TOI_DA_DAP_AN).fill("")].slice(0, TOI_DA_DAP_AN) as string[];
  const dung = cau?.key && "choice" in cau.key ? cau.key.choice : -1;
  const so = cau?.key && "value" in cau.key ? cau.key : null;
  const id = (s: string) => `${s}-${hau}`;
  return (
    <form action={action} className="form-grid">
      <input type="hidden" name="clubId" value={co.clubId} />
      <input type="hidden" name="locale" value={co.locale} />
      <input type="hidden" name="org" value={co.org} />
      <input type="hidden" name="challengeId" value={challengeId} />
      {cau?.id && <input type="hidden" name="id" value={cau.id} />}
      <input type="hidden" name="sort" value={cau?.sort ?? 0} />
      {loai === "QUIZ" ? (
        <div className="field">
          <label htmlFor={id("kind")}>{t.giu("cau.loai")}</label>
          <select id={id("kind")} name="kind" defaultValue={kind} disabled={khoa}>
            <option value="mcq">{t("cau.loaiMcq")}</option>
            <option value="numeric">{t("cau.loaiSo")}</option>
          </select>
          <span className="hint">{t.giu("cau.loaiHint")}</span>
        </div>
      ) : <input type="hidden" name="kind" value="upload" />}
      <div className="field">
        <label htmlFor={id("stem")}>{loai === "MEDIA" ? t.giu("cau.deMedia") : t.giu("cau.noiDung")}</label>
        <textarea id={id("stem")} name="stem" defaultValue={cau?.stem ?? ""} maxLength={1000} disabled={khoa} required />
      </div>
      <div className="field">
        <label htmlFor={id("dokho")}>{t.giu("cau.doKho")}</label>
        <select id={id("dokho")} name="doKho" defaultValue={cau?.difficulty ?? "medium"} disabled={khoa}>
          {DO_KHO.map((d) => <option key={d} value={d}>{t(`doKho.${d}`)}</option>)}
        </select>
      </div>
      {loai === "QUIZ" && (
        <>
          <fieldset className="field">
            <legend>{t.giu("cau.dapAnMcq")}</legend>
            {opts.map((o, i) => (
              <div key={i} className="dap-an">
                <label><input type="radio" name="dung" value={i} defaultChecked={i === dung} disabled={khoa} aria-label={t("cau.dapAnDungSo", { so: i + 1 })} /></label>
                <input name={`dapAn${i}`} type="text" defaultValue={o} maxLength={200} disabled={khoa} aria-label={t("cau.luaChon", { so: i + 1 })} />
              </div>
            ))}
            <span className="hint">{t.giu("cau.dapAnMcqHint")}</span>
          </fieldset>
          <fieldset className="field">
            <legend>{t.giu("cau.dapAnSo")}</legend>
            <div className="o-ngan">
              <div className="field">
                <label htmlFor={id("giatri")}>{t.giu("cau.giaTri")}</label>
                <input id={id("giatri")} name="giaTri" type="number" step="any" inputMode="decimal" defaultValue={so?.value ?? ""} disabled={khoa} />
              </div>
              <div className="field">
                <label htmlFor={id("saiso")}>{t.giu("cau.saiSo")}</label>
                <input id={id("saiso")} name="saiSo" type="number" min={0} step="any" inputMode="decimal" defaultValue={so?.tolerance ?? 0} disabled={khoa} />
              </div>
            </div>
            <span className="hint">{t.giu("cau.dapAnSoHint")}</span>
          </fieldset>
        </>
      )}
      <MoKhiSai ten={t.giu("cau.tuyChon")}>
        <div className="field">
          <label htmlFor={id("nhom")}>{t.giu("cau.nhom")}</label>
          <input id={id("nhom")} name="nhom" type="text" defaultValue={cau?.bankGroup ?? ""} maxLength={64} disabled={khoa} />
          <span className="hint">{t.giu("cau.nhomHint")}</span>
        </div>
        <div className="field">
          <label htmlFor={id("diem")}>{t.giu("cau.diem")}</label>
          <input id={id("diem")} name="diem" type="number" className="be-so" min={1} max={10} step={1} inputMode="numeric" defaultValue={cau?.points ?? 1} disabled={khoa} required />
        </div>
      </MoKhiSai>
      {!khoa && (
        <div className="row-actions">
          <NutGui className={cau?.id ? "btn btn-secondary" : "btn btn-primary"}>{cau?.id ? t.giu("cau.luu") : t.giu("cau.them")}</NutGui>
        </div>
      )}
    </form>
  );
}
