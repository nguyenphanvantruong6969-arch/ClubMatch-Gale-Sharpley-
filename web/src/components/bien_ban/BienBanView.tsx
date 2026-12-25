import { getTranslations } from "@/i18n/dich_may_chu";
import NutIn from "@/components/chu_nhiem/NutIn";
import { nguonQuyetDinh, type BienBan } from "@/lib/phan_bo/bien_ban";
import { phanTramChu } from "@/lib/phan_bo/cong_bang";

/** BS3: biên bản bốc thăm của một lần xếp (in / Lưu PDF bằng hộp in). Không có số bốc thăm của từng em. */
export default async function BienBanView({ locale, d }: { locale: string; d: BienBan }) {
  const t = await getTranslations({ locale, namespace: "bs3.bienBan" });
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const luc = (s: string | null) => (s ? fmt.format(new Date(s)) : "—");
  const n = nguonQuyetDinh(d.tong);
  const hang: [string, string | number][] = [
    [t("truong"), d.term.org], [t("hocKy"), d.term.name], [t("giaiDoan"), d.term.phase], [t("soLan"), d.so_lan_xep],
    [t("hatGiong"), d.run.seed], [t("khoaLuc"), luc(d.khoa_luc)], [t("chayLuc"), luc(d.run.created_at)],
    [t("nguoiChay"), d.run.ai_chay || t("khongRoNguoi")],
  ];
  return (
    <>
      <div className="row-actions no-print"><NutIn nhan={t.giu("inPdf")} /></div>
      <p><span className={d.run.chosen_at ? "chip chip-ok" : "chip"}>{d.run.chosen_at ? t.giu("chinhThuc", { luc: luc(d.run.chosen_at) }) : t.giu("moPhong", { luc: luc(d.run.created_at) })}</span></p>
      <section className="section" aria-labelledby="bb-chung">
        <table className="progress-table"><tbody>
          {hang.map(([k, v], i) => <tr key={i}><th scope="row">{k}</th><td>{v}</td></tr>)}
          <tr><th scope="row">{t.giu("hashVao")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.input_hash}</code></td></tr>
          <tr><th scope="row">{t.giu("hashRa")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.result_hash}</code></td></tr>
          <tr><th scope="row">{t.giu("dauVanTay")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.dau_van_tay ?? t("khongDauVanTay")}</code></td></tr>
        </tbody></table>
        <p className="muted">{t.giu("giaiThichHat")}</p>
      </section>
      <section className="section" aria-labelledby="bb-dem">
        <h2 id="bb-dem">{t.giu("dem")}</h2>
        <table className="progress-table"><tbody>
          <tr><th scope="row">{t.giu("tongLuot")}</th><td>{d.tong.n}</td></tr>
          <tr><th scope="row">{t.giu("soEm")}</th><td>{d.tong.so_em}</td></tr>
          <tr><th scope="row">{t.giu("daXep")}</th><td>{n.daXep}</td></tr>
          <tr><th scope="row">{t.giu("nhoDuLieu")}</th><td>{n.nhoDuLieu}</td></tr>
          <tr><th scope="row">{t.giu("nhoBocTham")}</th><td>{t.giu("pt", { n: n.nhoBocTham, pt: phanTramChu(locale, n.nhoBocThamTi) })}</td></tr>
          <tr><th scope="row">{t.giu("chamBocTham")}</th><td>{t.giu("pt", { n: n.chamBocTham, pt: phanTramChu(locale, n.chamBocThamTi) })}</td></tr>
          <tr><th scope="row">{t.giu("chuaCo")}</th><td>{d.tong.chua_co}</td></tr>
        </tbody></table>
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
