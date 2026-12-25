import { getTranslations } from "@/i18n/dich_may_chu";
import NutIn from "@/components/chu_nhiem/NutIn";
import { sapPhieu, type PhieuGiaiTrinh } from "@/lib/phan_bo/bien_ban";
import { cauLyDo, sapDong, trangThaiDong } from "@/lib/phan_bo/ly_do";

/** BS3: phiếu giải trình, mỗi học sinh một phiếu (mỗi phiếu một trang khi in). Câu lý do dựng từ `reason_code` qua `ly_do.ts`. */
export default async function PhieuView({ locale, d }: { locale: string; d: PhieuGiaiTrinh }) {
  const t = await getTranslations({ locale, namespace: "bs3.phieu" });
  const k = await getTranslations({ locale, namespace: "ketQua" });
  const dich = k.long;
  const phieu = sapPhieu(d.phieu);
  if (phieu.length === 0) return <p>{t.giu("trong")}</p>;
  const nhanBuoi = new Map(d.buoi.map((b, i) => [b.id, { label: b.label, i }]));
  return (
    <>
      <div className="row-actions no-print"><NutIn nhan={t.giu("inPdf")} /><span className="muted">{t.ghep((t) => `${t("soPhieu", { n: phieu.length })}. ${t("goiYIn")}`)}</span></div>
      {phieu.length > 1 && <p className="muted no-print">{t.giu("chuThich")}</p>}
      <div className={phieu.length > 1 ? "luoi-the" : undefined}>
      {phieu.map((p, i) => (
        <section key={p.ms} className="section" style={i > 0 ? { breakBefore: "page" } : undefined} aria-labelledby={`p-${i}`}>
          <p className="chi-in">{d.term.name}</p>
          <h2 id={`p-${i}`}>{p.ten || t.giu("khongTen")}</h2>
          <p className="muted">{t.ghep((t) => `${t("ma")}: ${p.ma || "—"}, ${t("lop")}: ${p.lop || t("khongLop")}`)}</p>
          {[...p.dong].sort((a, b) => (nhanBuoi.get(a.day_id)?.i ?? 99) - (nhanBuoi.get(b.day_id)?.i ?? 99)).map((x) => (
            <div key={x.day_id} className="notice-item">
              <h3>{nhanBuoi.get(x.day_id)?.label}</h3>
              <p><strong>{x.club_id ? (x.rank ? t.giu("chonNv", { clb: x.club ?? "", nv: x.rank }) : t.giu("chonTuDo", { clb: x.club ?? "" })) : t.giu("chuaCoCho")}</strong></p>
              <ul>
                {sapDong(x.lines).map((l, j) => (
                  <li key={j}><span className="chip">{trangThaiDong(l) === "cho" ? dich.giu("chip.cho", { vt: l.waitlist_pos ?? 0 }) : dich.giu(`chip.${trangThaiDong(l)}`)}</span>{" "}
                    {dich.ghep((dich) => cauLyDo(dich as never, l, l.club ?? ""))}</li>
                ))}
              </ul>
            </div>
          ))}
          <p className={phieu.length > 1 ? "muted chi-in" : "muted"}>{t.giu("chuThich")}</p>
        </section>
      ))}
      </div>
    </>
  );
}
