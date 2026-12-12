import { gioVnDayDu, rutMa, soSanh, type BoLoc, type DongNhatKy, HANH_DONG } from "@/lib/nhat_ky/nhat_ky";

type Dich = (khoa: string, tham?: Record<string, string | number>) => string;

const DAU = { them: "+", xoa: "−", doi: "~" } as const;

/** Bảng nhật ký chỉ đọc + bộ lọc (biểu mẫu GET, không cần JavaScript) + trang trước/sau. Nhận CHỮ đã dịch qua `tx`. */
export default function NhatKyBang({ dong, loc, coTrangSau, hrefTruoc, hrefSau, tx, coMa }: {
  dong: DongNhatKy[];
  loc: BoLoc;
  coTrangSau: boolean;
  hrefTruoc: string | null;
  hrefSau: string | null;
  tx: Dich;
  coMa: (khoa: string) => boolean;
}) {
  const nhan = (loai: "hanhDong" | "doiTuong", ma: string) => (coMa(`${loai}.${ma}`) ? tx(`${loai}.${ma}`) : ma);
  return (
    <>
      <form method="get" className="section" aria-label={tx("loc.tieuDe")}>
        <p>
          <label htmlFor="nk-action">{tx("loc.hanhDong")}</label>{" "}
          <select id="nk-action" name="action" defaultValue={loc.action}>
            <option value="">{tx("loc.tatCa")}</option>
            {HANH_DONG.map((a) => <option key={a} value={a}>{nhan("hanhDong", a)}</option>)}
          </select>
        </p>
        <p>
          <label htmlFor="nk-tu">{tx("loc.tu")}</label>{" "}
          <input id="nk-tu" name="tu" type="date" defaultValue={loc.tu} />{" "}
          <label htmlFor="nk-den">{tx("loc.den")}</label>{" "}
          <input id="nk-den" name="den" type="date" defaultValue={loc.den} />
        </p>
        <p><button className="btn btn-secondary" type="submit">{tx("loc.loc")}</button></p>
      </form>
      {dong.length === 0 ? (
        <p className="muted" role="status">{tx("trong")}</p>
      ) : (
        <ul className="portal-list">
          {dong.map((d) => {
            const doi = soSanh(d.before, d.after);
            return (
              <li key={d.id} className="section">
                <h2>{nhan("hanhDong", d.action)} · {nhan("doiTuong", d.entity)}</h2>
                <p className="muted">
                  <time dateTime={d.at}>{gioVnDayDu(d.at)}</time>
                  {" · "}{d.actor_id ? tx("nguoiLam", { ma: rutMa(d.actor_id) }) : tx("heThong")}
                </p>
                {doi.length === 0 ? (
                  <p className="muted">{tx("khongDoi")}</p>
                ) : (
                  <ul>
                    {doi.map((x) => (
                      <li key={x.khoa}>
                        <span aria-hidden="true">{DAU[x.kieu]} </span>
                        <strong>{x.khoa}</strong>
                        {": "}
                        {x.kieu === "them" && <>{tx("them")} <code>{x.sau}</code></>}
                        {x.kieu === "xoa" && <>{tx("xoa")} <code>{x.truoc}</code></>}
                        {x.kieu === "doi" && <><code>{x.truoc}</code> → <code>{x.sau}</code></>}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <nav aria-label={tx("trang.nhan")}>
        {hrefTruoc && <a className="btn btn-secondary" href={hrefTruoc}>{tx("trang.truoc")}</a>}{" "}
        {coTrangSau && hrefSau && <a className="btn btn-secondary" href={hrefSau}>{tx("trang.sau")}</a>}
        <p className="muted">{tx("trang.so", { so: loc.trang })}</p>
      </nav>
    </>
  );
}
