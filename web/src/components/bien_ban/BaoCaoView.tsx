import { getTranslations } from "@/i18n/dich_may_chu";
import NutIn from "@/components/chu_nhiem/NutIn";
import type { BaoCao } from "@/lib/phan_bo/bien_ban";
import { phanTramChu } from "@/lib/phan_bo/cong_bang";
import { CAU_PHAN_HOI, phanTram } from "@/lib/phan_bo/phan_hoi";

/** BS3: báo cáo tổng hợp một học kỳ (một trang in). `chinhThuc` false = lần xếp thử: ghi «mô phỏng». */
export default async function BaoCaoView({ locale, tenHocKy, b, chinhThuc }: { locale: string; tenHocKy: string; b: BaoCao; chinhThuc: boolean }) {
  const t = await getTranslations({ locale, namespace: "bs3.baoCao" });
  const k = await getTranslations({ locale, namespace: "ketQua" });
  const pt = (n: number, ti: number) => t("pt", { n, pt: phanTramChu(locale, ti) });
  const hang = (nhan: string, v: string | number) => <tr><th scope="row">{nhan}</th><td>{v}</td></tr>;
  return (
    <>
      <div className="row-actions no-print"><NutIn nhan={t.giu("inPdf")} /></div>
      <p><span className={chinhThuc ? "chip chip-ok" : "chip"}>{chinhThuc ? t.giu("soThat") : t.giu("moPhong")}</span> <span className="muted">{tenHocKy}</span></p>
      <div className="gy-hai-cot">
      <section className="section" aria-labelledby="bc-xep">
        <h2 id="bc-xep">{t.giu("xepHang")}</h2>
        <p className="muted">{t.giu("luot", { n: b.luot, em: b.soEm })}</p>
        <table className="progress-table"><tbody>
          {hang(t("nv1"), pt(b.nv1, b.nv1Ti))}{hang(t("top2"), pt(b.top2, b.top2Ti))}{hang(t("nvSau"), b.nvSau)}
          {hang(t("tuDo"), pt(b.tuDo, b.tuDoTi))}{hang(t("chuaCo"), pt(b.chuaCo, b.chuaCoTi))}
        </tbody></table>
      </section>
      <div>
      <section className="section" aria-labelledby="bc-cho">
        <h2 id="bc-cho">{t.giu("cho")}</h2>
        <table className="progress-table"><tbody>
          {hang(t("choXep"), b.cho.choXep)}{hang(t("choGiu"), b.cho.dangGiu)}{hang(t("choNhan"), b.cho.daNhan)}
        </tbody></table>
      </section>
      <section className="section" aria-labelledby="bc-kn">
        <h2 id="bc-kn">{t.giu("khieuNai")}</h2>
        <table className="progress-table"><tbody>
          {hang(t("khieuNaiTong"), b.khieuNai.tong)}{hang(t("khieuNaiCho"), b.khieuNai.cho)}{hang(t("khieuNaiDangXem"), b.khieuNai.dangXem)}
          {hang(t("khieuNaiChap"), b.khieuNai.chapNhan)}{hang(t("khieuNaiTu"), b.khieuNai.tuChoi)}
        </tbody></table>
      </section>
      </div>
      </div>
      {b.phanHoi && (
        <section className="section" aria-labelledby="bc-ph">
          <h2 id="bc-ph">{t.giu("phanHoi")}</h2>
          <p>{t.giu("phanHoiSo", { n: b.phanHoi.traLoi, tong: b.phanHoi.coKetQua })}</p>
          {b.phanHoi.phanBo ? (
            <ul>{CAU_PHAN_HOI.map((c) => <li key={c}>{k(`phanHoi.cau.${c}.hoi` as never) || c}
              <ul>{b.phanHoi!.phanBo![c].map((n, i) => <li key={i}>{k.ghep((k) => k("phanHoi.admin.dong" as never, { nhan: k(`phanHoi.cau.${c}.${i + 1}` as never), n, pt: phanTramChu(locale, phanTram(b.phanHoi!.phanBo![c], i)) } as never))}</li>)}</ul></li>)}</ul>
          ) : <p className="muted">{t.giu("phanHoiAn", { min: b.phanHoi.toiThieu })}</p>}
        </section>
      )}
      <p className="muted">{t.giu("ghiChu")}</p>
    </>
  );
}
