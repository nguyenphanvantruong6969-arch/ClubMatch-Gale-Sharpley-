import { getTranslations } from "next-intl/server";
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
      <div className="row-actions no-print"><NutIn nhan={t("inPdf")} /></div>
      <p><span className={d.run.chosen_at ? "chip chip-ok" : "chip"}>{d.run.chosen_at ? t("chinhThuc", { luc: luc(d.run.chosen_at) }) : t("moPhong", { luc: luc(d.run.created_at) })}</span></p>
      <section className="section" aria-labelledby="bb-chung">
        <table className="progress-table"><tbody>
          {hang.map(([k, v], i) => <tr key={i}><th scope="row">{k}</th><td>{v}</td></tr>)}
          <tr><th scope="row">{t("hashVao")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.input_hash}</code></td></tr>
          <tr><th scope="row">{t("hashRa")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.result_hash}</code></td></tr>
          <tr><th scope="row">{t("dauVanTay")}</th><td><code style={{ wordBreak: "break-all" }}>{d.run.dau_van_tay ?? t("khongDauVanTay")}</code></td></tr>
        </tbody></table>
        <p className="muted">{t("giaiThichHat")}</p>
      </section>
      <section className="section" aria-labelledby="bb-dem">
        <h2 id="bb-dem">{t("dem")}</h2>
        <table className="progress-table"><tbody>
          <tr><th scope="row">{t("tongLuot")}</th><td>{d.tong.n}</td></tr>
          <tr><th scope="row">{t("soEm")}</th><td>{d.tong.so_em}</td></tr>
          <tr><th scope="row">{t("daXep")}</th><td>{n.daXep}</td></tr>
          <tr><th scope="row">{t("nhoDuLieu")}</th><td>{n.nhoDuLieu}</td></tr>
          <tr><th scope="row">{t("nhoBocTham")}</th><td>{t("pt", { n: n.nhoBocTham, pt: phanTramChu(locale, n.nhoBocThamTi) })}</td></tr>
          <tr><th scope="row">{t("chamBocTham")}</th><td>{t("pt", { n: n.chamBocTham, pt: phanTramChu(locale, n.chamBocThamTi) })}</td></tr>
          <tr><th scope="row">{t("chuaCo")}</th><td>{d.tong.chua_co}</td></tr>
        </tbody></table>
        <p className="muted">{t("ghiChuDem")}</p>
      </section>
      <section className="section" aria-labelledby="bb-ky">
        <h2 id="bb-ky">{t("kyTen")}</h2>
        <div className="row-actions" style={{ justifyContent: "space-between", minHeight: "7rem", alignItems: "flex-start" }}>
          <p>{t("nguoiLap")}</p><p>{t("nguoiChungKien")}</p><p>{t("ngayKy")}: …… / …… / ……</p>
        </div>
      </section>
    </>
  );
}
