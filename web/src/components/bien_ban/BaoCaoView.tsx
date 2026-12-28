import type { ReactNode } from "react";
import { getTranslations } from "@/i18n/dich_may_chu";
import NutIn from "@/components/chu_nhiem/NutIn";
import type { BaoCao } from "@/lib/phan_bo/bien_ban";
import { phanTramChu } from "@/lib/phan_bo/cong_bang";
import { CAU_PHAN_HOI, phanTram } from "@/lib/phan_bo/phan_hoi";

/** BS3: báo cáo tổng hợp một học kỳ (một trang in). `chinhThuc` false = lần xếp thử: ghi «mô phỏng». */
export default async function BaoCaoView({ locale, tenHocKy, b, chinhThuc }: { locale: string; tenHocKy: string; b: BaoCao; chinhThuc: boolean }) {
  const t = await getTranslations({ locale, namespace: "bs3.baoCao" });
  const k = await getTranslations({ locale, namespace: "ketQua" });
  const pt = (n: number, ti: number) => t.ghep((t, l) => t("pt", { n, pt: phanTramChu(l, ti) }));
  const hang = (nhan: string, v: ReactNode) => <tr><th scope="row">{t.giu(nhan)}</th><td>{v}</td></tr>;
  return (
    <>
      <div className="row-actions no-print"><NutIn nhan={t.giu("inPdf")} /></div>
      <p><span className={chinhThuc ? "chip chip-ok" : "chip"}>{chinhThuc ? t.giu("soThat") : t.giu("moPhong")}</span> <span className="muted">{tenHocKy}</span></p>
      <div className="gy-hai-cot">
      <section className="section" aria-labelledby="bc-xep">
        <h2 id="bc-xep">{t.giu("xepHang")}</h2>
        <p className="muted">{t.giu("luot", { n: b.luot, em: b.soEm })}</p>
        <div className="bang-hai-cot"><table className="progress-table"><tbody>
          {hang("nv1", pt(b.nv1, b.nv1Ti))}{hang("top2", pt(b.top2, b.top2Ti))}{hang("nvSau", b.nvSau)}
          {hang("tuDo", pt(b.tuDo, b.tuDoTi))}{hang("chuaCo", pt(b.chuaCo, b.chuaCoTi))}
        </tbody></table></div>
      </section>
      <div>
      <section className="section" aria-labelledby="bc-cho">
        <h2 id="bc-cho">{t.giu("cho")}</h2>
        <div className="bang-hai-cot"><table className="progress-table"><tbody>
          {hang("choXep", b.cho.choXep)}{hang("choGiu", b.cho.dangGiu)}{hang("choNhan", b.cho.daNhan)}
        </tbody></table></div>
      </section>
      <section className="section" aria-labelledby="bc-kn">
        <h2 id="bc-kn">{t.giu("khieuNai")}</h2>
        <div className="bang-hai-cot"><table className="progress-table"><tbody>
          {hang("khieuNaiTong", b.khieuNai.tong)}{hang("khieuNaiCho", b.khieuNai.cho)}{hang("khieuNaiDangXem", b.khieuNai.dangXem)}
          {hang("khieuNaiChap", b.khieuNai.chapNhan)}{hang("khieuNaiTu", b.khieuNai.tuChoi)}
        </tbody></table></div>
      </section>
      </div>
      </div>
      {b.phanHoi && (
        <section className="section" aria-labelledby="bc-ph">
          <h2 id="bc-ph">{t.giu("phanHoi")}</h2>
          <p>{t.giu("phanHoiSo", { n: b.phanHoi.traLoi, tong: b.phanHoi.coKetQua })}</p>
          {b.phanHoi.phanBo ? (
            <ul>{CAU_PHAN_HOI.map((c) => <li key={c}>{k.giu(`phanHoi.cau.${c}.hoi`)}
              <ul>{b.phanHoi!.phanBo![c].map((n, i) => <li key={i}>{k.ghep((k, l) => k("phanHoi.admin.dong" as never, { nhan: k(`phanHoi.cau.${c}.${i + 1}` as never), n, pt: phanTramChu(l, phanTram(b.phanHoi!.phanBo![c], i)) } as never))}</li>)}</ul></li>)}</ul>
          ) : <p className="muted">{t.giu("phanHoiAn", { min: b.phanHoi.toiThieu })}</p>}
        </section>
      )}
      <p className="muted">{t.giu("ghiChu")}</p>
    </>
  );
}
