import { phanTramChu } from "@/lib/phan_bo/cong_bang";
import { getTranslations } from "@/i18n/dich_may_chu";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { layPhien } from "@/lib/auth/phien";
import { DIEM, docThongKeKhaoSat, phanTramKhaoSat } from "@/lib/phan_bo/khao_sat";

/**
 * BS1: tổng hợp khảo sát tuần 3 cho admin. Chỉ số tổng hợp, dưới ngưỡng 5 thì chỉ có số người trả lời; theo CLB chỉ hiện CLB đủ
 * câu trả lời (SQL đã che bù). Không bao giờ có nhận xét chữ. Đây là câu trả lời THẬT nên không gắn nhãn mô phỏng. Lỗi đọc thì không hiện.
 */
export default async function TongHopKhaoSat({ locale, termId }: { locale: string; termId: string }) {
  const p = await layPhien();
  if ("loi" in p) return null;
  const r = await docThongKeKhaoSat(p.rest, termId);
  if (!r.ok || !r.data) return null;
  const d = r.data;
  if (d.trang_thai === "chua_cong_bo") return null;
  const t = await getTranslations({ locale, namespace: "bs1" });
  return (
    <HangGap nhom="pb" ten={t.giu("admin.tieuDe")} tinhTrang={`${d.tra_loi}/${d.co_cho}`}>
      <p>{t.giu("admin.moTa", { tra: d.tra_loi, co: d.co_cho })}</p>
      {!d.tong ? (
        <p className="muted">{t.giu("admin.itNguoi", { toi: d.toi_thieu })}</p>
      ) : (
        <>
          <p>{t.giu("admin.diemTb", { diem: d.tong.diem_tb })}</p>
          <ul>
            {DIEM.map((v, i) => (
              <li key={v}>{t.ghep((t, l) => t("admin.dong", { nhan: t(`diem.${v}` as never), n: d.tong!.phan_bo[i], pt: phanTramChu(l, phanTramKhaoSat(d.tong!.phan_bo, i)) }))}</li>
            ))}
          </ul>
          <p>{t.giu("admin.chonLai", { co: d.tong.chon_lai[0], khong: d.tong.chon_lai[1] })}</p>
          <p className="muted">{t.giu("admin.coNhanXet", { n: d.tong.co_nhan_xet })}</p>
          {d.clb.length > 0 && (
            <>
              <h3>{t.giu("admin.theoClb")}</h3>
              <ul>
                {d.clb.map((c) => (
                  <li key={c.club_id}>{t.giu("admin.clbDong", { ten: c.ten, tra: c.tra_loi, diem: c.diem_tb, co: c.chon_lai[0], khong: c.chon_lai[1] })}</li>
                ))}
              </ul>
            </>
          )}
          {d.clb_an > 0 && <p className="muted">{t.giu("admin.clbAn", { n: d.clb_an })}</p>}
        </>
      )}
    </HangGap>
  );
}
