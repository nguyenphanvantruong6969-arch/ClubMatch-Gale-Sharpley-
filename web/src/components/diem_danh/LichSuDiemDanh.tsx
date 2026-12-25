import { getTranslations } from "next-intl/server";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { canTraCho, SO_BUOI_XET, type DiemDanhClb } from "@/lib/phan_bo/diem_danh";

const KY: Record<string, string> = { co_mat: "✓", vang: "V", vang_phep: "P" };

/** D6: 6 buổi điểm danh gần nhất, gấp lại (BN2). Em vắng nhiều vẫn hiện riêng ở mục trả chỗ. */
export default async function LichSuDiemDanh({ locale, d }: { locale: string; d: DiemDanhClb }) {
  if (d.buoi_gan_day.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "diemDanh" });
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { day: "numeric", month: "numeric", timeZone: "UTC" });
  const buoi = [...d.buoi_gan_day].reverse();
  return (
    <HangGap nhom="ca-ky" ten={t("lichSu")} tinhTrang={t("soBuoi", { n: buoi.length })}>
      <p className="muted">{t("chuThich")}</p>
      <div className="table-wrap bang-du cuon-cuoi">
        <table className="progress-table">
          <caption className="visually-hidden">{t("lichSu")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("cot.ten")}</th>
              {buoi.map((b) => <th key={b.id} scope="col">{fmt.format(new Date(`${b.ngay}T00:00:00Z`))}</th>)}
              <th scope="col" className="cot-so">{t("cot.vangGanDay", { so: SO_BUOI_XET })}</th>
            </tr>
          </thead>
          <tbody>
            {d.hoc_sinh.map((h) => (
              <tr key={h.membership_id}>
                <th scope="row">{h.ten || t("khongTen")}</th>
                {buoi.map((b) => {
                  const s = b.diem[h.membership_id];
                  return <td key={b.id}>{s ? <abbr title={t(`trangThai.${s}`)}>{KY[s]}</abbr> : <span className="muted">-</span>}</td>;
                })}
                <td className="cot-so">{canTraCho(h.vang_gan_day) ? <span className="chip chip-can">{h.vang_gan_day}</span> : h.vang_gan_day}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </HangGap>
  );
}
