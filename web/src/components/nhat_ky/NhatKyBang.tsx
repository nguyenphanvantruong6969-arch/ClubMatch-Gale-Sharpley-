import type { Dich } from "@/i18n/giu_cho";
import LienKet from "@/components/LienKet";
import { gioVnDayDu, rutMa, soSanh, type BoLoc, type DongNhatKy, HANH_DONG } from "@/lib/nhat_ky/nhat_ky";


const DAU = { them: "+", xoa: "−", doi: "~" } as const;

/** Bảng nhật ký chỉ đọc + bộ lọc (biểu mẫu GET, không cần JavaScript) + trang trước/sau. Nhận CHỮ đã dịch qua `tx`. */
export default function NhatKyBang({ canhLoc, dong, loc, coTrangSau, hrefTruoc, hrefSau, tx, coMa }: {
  /** Đứng cùng dòng với bộ lọc. */
  canhLoc?: React.ReactNode;
  dong: DongNhatKy[];
  loc: BoLoc;
  coTrangSau: boolean;
  hrefTruoc: string | null;
  hrefSau: string | null;
  tx: Dich;
  coMa: (khoa: string) => boolean;
}) {
  const nhan = (loai: "hanhDong" | "doiTuong" | "cot", ma: string, tx: (k: string, v?: Record<string, string>) => string) => (coMa(`${loai}.${ma}`) ? tx(`${loai}.${ma}`) : tx("maKhac", { ma }));
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--s-md)", alignItems: "flex-start" }}>
      <form method="get" className="form-row" style={{ marginBlock: 0 }} aria-label={tx("loc.tieuDe")}>
        <div className="field">
          <label htmlFor="nk-action">{tx.giu("loc.hanhDong")}{tx.chon((tx) => [tx("loc.tatCa"), ...HANH_DONG.map((a) => tx(`hanhDong.${a}`))])}</label>
          <select id="nk-action" name="action" defaultValue={loc.action}>
            <option value="">{tx("loc.tatCa")}</option>
            {HANH_DONG.map((a) => <option key={a} value={a}>{nhan("hanhDong", a, tx)}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="nk-tu">{tx.giu("loc.tu")}</label><input id="nk-tu" name="tu" type="date" defaultValue={loc.tu} /></div>
        <div className="field"><label htmlFor="nk-den">{tx.giu("loc.den")}</label><input id="nk-den" name="den" type="date" defaultValue={loc.den} /></div>
        <button className="btn btn-secondary" type="submit">{tx.giu("loc.loc")}</button>
      </form>
      {canhLoc}
      </div>
      {dong.length === 0 ? (
        <p className="muted" role="status">{tx.giu("trong")}</p>
      ) : (
        <div className="hang-gap-ds" style={{ maxInlineSize: "none" }}>
          {dong.map((d) => {
            const doi = soSanh(d.before, d.after);
            return (
              <details key={d.id} className="hang-gap">
                <summary>
                  <span>{tx.ghep((tx) => `${nhan("hanhDong", d.action, tx)}, ${nhan("doiTuong", d.entity, tx)}`)}</span>
                  <span className="hang-gap-tt">{tx.doan((tx) => <><time dateTime={d.at}>{gioVnDayDu(d.at)}</time>, {d.actor_id ? tx("nguoiLam", { ma: rutMa(d.actor_id) }) : tx("heThong")}</>)}</span>
                </summary>
                <div className="hang-gap-than">
                  {doi.length === 0 ? (
                    <p className="muted">{tx.giu("khongDoi")}</p>
                  ) : (
                    <ul>
                      {doi.map((x) => (
                        <li key={x.khoa}>{tx.doan((tx) => <><span aria-hidden="true">{DAU[x.kieu]} </span>
                          <strong>{nhan("cot", x.khoa, tx)}</strong>
                          {": "}
                          {x.kieu === "them" && <>{tx("them")} <code>{x.sau}</code></>}
                          {x.kieu === "xoa" && <>{tx("xoa")} <code>{x.truoc}</code></>}
                          {x.kieu === "doi" && <><code>{x.truoc}</code> → <code>{x.sau}</code></>}</>)}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      )}
      <nav aria-label={tx("trang.nhan")} className="row-actions">
        {hrefTruoc && <LienKet className="link-btn" href={hrefTruoc}>{tx.giu("trang.truoc")}</LienKet>}
        {coTrangSau && hrefSau && <LienKet className="link-btn" href={hrefSau}>{tx.giu("trang.sau")}</LienKet>}
        <span className="muted">{tx.giu("trang.so", { so: loc.trang })}</span>
      </nav>
    </>
  );
}
