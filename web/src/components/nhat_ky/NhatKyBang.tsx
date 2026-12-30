import ONgay from "@/components/bieu_mau/ONgay";
import type { Dich } from "@/i18n/giu_cho";
import LienKet from "@/components/LienKet";
import { chuThe, docThayDoi, type GiaTri, type Ten } from "@/lib/nhat_ky/de_doc";
import { gioVnDayDu, rutMa, soSanh, type BoLoc, type DongNhatKy, HANH_DONG } from "@/lib/nhat_ky/nhat_ky";

/** Ba hành động do trigger ghi chung cho mọi bảng: đọc thành «Thêm thành viên», «Sửa mã mời»… */
const CHUNG = new Set(["insert", "update", "delete"]);

/** Bảng nhật ký chỉ đọc + bộ lọc (biểu mẫu GET, không cần JavaScript) + trang trước/sau. Nhận CHỮ đã dịch qua `tx`. */
export default function NhatKyBang({ canhLoc, dong, loc, coTrangSau, hrefTruoc, hrefSau, tx, coMa, ten = {} }: {
  /** Đứng cùng dòng với bộ lọc. */
  canhLoc?: React.ReactNode;
  dong: DongNhatKy[];
  loc: BoLoc;
  coTrangSau: boolean;
  hrefTruoc: string | null;
  hrefSau: string | null;
  tx: Dich;
  coMa: (khoa: string) => boolean;
  /** NK1: mã (uuid) -> tên, để hiện tên thay cho mã. */
  ten?: Ten;
}) {
  const nhan = (loai: "hanhDong" | "doiTuong" | "cot", ma: string, tx: (k: string, v?: Record<string, string>) => string) => (coMa(`${loai}.${ma}`) ? tx(`${loai}.${ma}`) : tx("maKhac", { ma }));
  const giaTri = (g: GiaTri, tx: (k: string, v?: Record<string, string>) => string): string => {
    if (g.loai === "chu") return g.chu;
    if (g.loai === "thu") return tx(`thu.${g.so}`);
    if (g.loai === "ma") return coMa(`giaTri.${g.cot}.${g.ma}`) ? tx(`giaTri.${g.cot}.${g.ma}`) : g.ma;
    return tx(g.khoa === "trong" ? "khongCo" : g.khoa);
  };
  const tieuDe = (d: DongNhatKy, tx: (k: string, v?: Record<string, string>) => string): string => {
    const hanhDong = nhan("hanhDong", d.action, tx), doiTuong = nhan("doiTuong", d.entity, tx), ai = chuThe(d, ten);
    const viec = CHUNG.has(d.action) ? tx("tieuDeDong", { hanhDong, doiTuong: doiTuong.toLowerCase() }) : ai ? hanhDong : `${hanhDong}, ${doiTuong}`;
    return ai ? `${viec}: ${ai}` : viec;
  };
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
        <div className="field"><label htmlFor="nk-tu">{tx.giu("loc.tu")}</label><ONgay id="nk-tu" name="tu" defaultValue={loc.tu} /></div>
        <div className="field"><label htmlFor="nk-den">{tx.giu("loc.den")}</label><ONgay id="nk-den" name="den" defaultValue={loc.den} /></div>
        <button className="btn btn-secondary" type="submit">{tx.giu("loc.loc")}</button>
      </form>
      {canhLoc}
      </div>
      {dong.length === 0 ? (
        <p className="muted" role="status">{tx.giu("trong")}</p>
      ) : (
        <div className="hang-gap-ds" style={{ maxInlineSize: "none" }}>
          {dong.map((d) => {
            const doi = docThayDoi(d, ten);
            return (
              <details key={d.id} className="hang-gap">
                <summary>
                  <span>{tx.ghep((tx) => tieuDe(d, tx))}</span>
                  <span className="hang-gap-tt">{tx.doan((tx) => <><time dateTime={d.at}>{gioVnDayDu(d.at)}</time>, {!d.actor_id ? tx("heThong") : ten[d.actor_id] ? tx("nguoiLam", { ma: ten[d.actor_id] }) : tx("nguoiKhongTen", { ma: rutMa(d.actor_id) })}</>)}</span>
                </summary>
                <div className="hang-gap-than">
                  {doi.length === 0 ? (
                    <p className="muted">{tx.giu(soSanh(d.before, d.after).length === 0 ? "khongDoi" : "khongChiTiet")}</p>
                  ) : (
                    <ul>
                      {doi.map((x) => (
                        <li key={x.khoa}>{tx.doan((tx) => <>
                          <strong>{nhan("cot", x.khoa, tx)}</strong>
                          {": "}
                          {x.truoc && giaTri(x.truoc, tx)}
                          {x.kieu === "doi" && x.truoc && " → "}
                          {x.sau && giaTri(x.sau, tx)}</>)}</li>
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
