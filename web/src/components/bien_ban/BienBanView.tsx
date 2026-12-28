import type { ReactNode } from "react";
import { ngayGio } from "@/i18n/ngay_gio";
import { getTranslations } from "@/i18n/dich_may_chu";
import NutIn from "@/components/chu_nhiem/NutIn";
import { nguonQuyetDinh, type BienBan } from "@/lib/phan_bo/bien_ban";
import { phanTramChu } from "@/lib/phan_bo/cong_bang";

/** BS3: biên bản bốc thăm của một lần xếp (in / Lưu PDF bằng hộp in). Không có số bốc thăm của từng em. */
export default async function BienBanView({ locale, d }: { locale: string; d: BienBan }) {
  const t = await getTranslations({ locale, namespace: "bs3.bienBan" });
  const fmt = ngayGio(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const luc = (s: string | null, l?: string) => (s ? fmt(s, l) : "—");
  const n = nguonQuyetDinh(d.tong);
  const hang: [string, ReactNode][] = [
    ["truong", d.term.org], ["hocKy", d.term.name], ["giaiDoan", d.term.phase], ["soLan", d.so_lan_xep],
    ["hatGiong", d.run.seed], ["khoaLuc", d.khoa_luc ? fmt.giu(d.khoa_luc) : "—"], ["chayLuc", fmt.giu(d.run.created_at)],
    ["nguoiChay", d.run.ai_chay || t.giu("khongRoNguoi")],
  ];
  return (
    <>
      <div className="row-actions no-print"><NutIn nhan={t.giu("inPdf")} /></div>
      <p><span className={d.run.chosen_at ? "chip chip-ok" : "chip"}>{d.run.chosen_at ? t.ghep((t, l) => t("chinhThuc", { luc: luc(d.run.chosen_at, l) })) : t.ghep((t, l) => t("moPhong", { luc: luc(d.run.created_at, l) }))}</span></p>
      <section className="section" aria-labelledby="bb-chung">
        <div className="bang-hai-cot"><table className="progress-table"><tbody>
          {hang.map(([k, v], i) => <tr key={i}><th scope="row">{t.giu(k)}</th><td>{v}</td></tr>)}
          <tr><th scope="row">{t.giu("hashVao")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.input_hash}</code></td></tr>
          <tr><th scope="row">{t.giu("hashRa")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.result_hash}</code></td></tr>
          <tr><th scope="row">{t.giu("dauVanTay")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.dau_van_tay ?? t.giu("khongDauVanTay")}</code></td></tr>
        </tbody></table></div>
        <p className="muted">{t.giu("giaiThichHat")}</p>
      </section>
      <section className="section" aria-labelledby="bb-dem">
        <h2 id="bb-dem">{t.giu("dem")}</h2>
        <div className="bang-hai-cot"><table className="progress-table"><tbody>
          <tr><th scope="row">{t.giu("tongLuot")}</th><td>{d.tong.n}</td></tr>
          <tr><th scope="row">{t.giu("soEm")}</th><td>{d.tong.so_em}</td></tr>
          <tr><th scope="row">{t.giu("daXep")}</th><td>{n.daXep}</td></tr>
          <tr><th scope="row">{t.giu("nhoDuLieu")}</th><td>{n.nhoDuLieu}</td></tr>
          <tr><th scope="row">{t.giu("nhoBocTham")}</th><td>{t.ghep((t, l) => t("pt", { n: n.nhoBocTham, pt: phanTramChu(l, n.nhoBocThamTi) }))}</td></tr>
          <tr><th scope="row">{t.giu("chamBocTham")}</th><td>{t.ghep((t, l) => t("pt", { n: n.chamBocTham, pt: phanTramChu(l, n.chamBocThamTi) }))}</td></tr>
          <tr><th scope="row">{t.giu("chuaCo")}</th><td>{d.tong.chua_co}</td></tr>
        </tbody></table></div>
        <p className="muted">{t.giu("ghiChuDem")}</p>
      </section>
      <section className="section" aria-labelledby="bb-ky">
        <h2 id="bb-ky">{t.giu("kyTen")}</h2>
        <div className="row-actions" style={{ justifyContent: "space-between", minHeight: "7rem", alignItems: "flex-start" }}>
          <p>{t.giu("nguoiLap")}</p><p>{t.giu("nguoiChungKien")}</p><p>{t.ghep((t) => `${t("ngayKy")}: …… / …… / ……`)}</p>
        </div>
      </section>
    </>
  );
}
