import { phanTramChu } from "@/lib/phan_bo/cong_bang";
import { getTranslations } from "@/i18n/dich_may_chu";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { layPhien } from "@/lib/auth/phien";
import { CAU_PHAN_HOI, docThongKe, phanTram } from "@/lib/phan_bo/phan_hoi";

/** C3: tổng hợp ba câu phản hồi cho admin (chỉ số tổng; dưới ngưỡng thì chỉ có số người trả lời). Lỗi đọc thì không hiện. */
export default async function TongHopPhanHoi({ locale, termId }: { locale: string; termId: string }) {
  const p = await layPhien();
  if ("loi" in p) return null;
  const r = await docThongKe(p.rest, termId);
  if (!r.ok || !r.data) return null;
  const t = await getTranslations({ locale, namespace: "ketQua" });
  const d = r.data;
  return (
    <HangGap nhom="pb" ten={t.giu("phanHoi.admin.tieuDe")} tinhTrang={`${d.tra_loi}/${d.co_ket_qua}`}>
      <p>{t.giu("phanHoi.admin.moTa", { tra: d.tra_loi, co: d.co_ket_qua })}</p>
      {!d.phan_bo ? (
        <p className="muted">{t.giu("phanHoi.admin.itNguoi", { toi: d.toi_thieu })}</p>
      ) : (
        CAU_PHAN_HOI.map((c) => {
          const dem = d.phan_bo![c] ?? [0, 0, 0];
          return (
            <div key={c}>
              <h3>{t.giu(`phanHoi.cau.${c}.hoi` as never)}</h3>
              <ul>
                {[0, 1, 2].map((i) => (
                  <li key={i}>{t.ghep((t) => t("phanHoi.admin.dong", { nhan: t(`phanHoi.cau.${c}.${i + 1}` as never), n: dem[i], pt: phanTramChu(locale, phanTram(dem, i)) }))}</li>
                ))}
              </ul>
            </div>
          );
        })
      )}
    </HangGap>
  );
}
