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
  const tx = (k: string, v?: Record<string, string | number>) => t(`admin.${k}` as never, v as never);
  return (
    <HangGap nhom="pb" ten={tx("tieuDe")} tinhTrang={`${d.tra_loi}/${d.co_cho}`}>
      <p>{tx("moTa", { tra: d.tra_loi, co: d.co_cho })}</p>
      {!d.tong ? (
        <p className="muted">{tx("itNguoi", { toi: d.toi_thieu })}</p>
      ) : (
        <>
          <p>{tx("diemTb", { diem: d.tong.diem_tb })}</p>
          <ul>
            {DIEM.map((v, i) => (
              <li key={v}>{t.ghep((t) => tx("dong", { nhan: t(`diem.${v}` as never), n: d.tong!.phan_bo[i], pt: phanTramChu(locale, phanTramKhaoSat(d.tong!.phan_bo, i)) }))}</li>
            ))}
          </ul>
          <p>{tx("chonLai", { co: d.tong.chon_lai[0], khong: d.tong.chon_lai[1] })}</p>
          <p className="muted">{tx("coNhanXet", { n: d.tong.co_nhan_xet })}</p>
          {d.clb.length > 0 && (
            <>
              <h3>{tx("theoClb")}</h3>
              <ul>
                {d.clb.map((c) => (
                  <li key={c.club_id}>{tx("clbDong", { ten: c.ten, tra: c.tra_loi, diem: c.diem_tb, co: c.chon_lai[0], khong: c.chon_lai[1] })}</li>
                ))}
              </ul>
            </>
          )}
          {d.clb_an > 0 && <p className="muted">{tx("clbAn", { n: d.clb_an })}</p>}
        </>
      )}
    </HangGap>
  );
}
