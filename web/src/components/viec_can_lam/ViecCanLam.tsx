import LienKet from "@/components/LienKet";
import type { ViecCanLam as Viec } from "@/lib/viec_can_lam/tong_hop";

type Dich = (khoa: string, tham?: Record<string, string | number>) => string;

/**
 * Danh sách "Việc cần làm" ở đầu trang học sinh. Chỉ trình bày: nhận CHỮ đã dịch qua `tx`, đường dẫn đã dựng sẵn.
 * Trạng thái luôn có chữ (và dấu ✓ khi xong), không dựa vào màu.
 */
export default function ViecCanLam({ viec, hrefDangKy, hrefThuThach, tx }: {
  viec: Viec;
  hrefDangKy: string;
  hrefThuThach: (id: string) => string;
  tx: Dich;
}) {
  const han = viec.han.loai === "khongHan" ? null : viec.han.loai === "dong" ? tx("han.dong") : tx(`han.${viec.han.loai}`, { so: viec.han.so });
  return (
    <section className="section" aria-labelledby="viec-can-lam-tieu-de">
      <h2 id="viec-can-lam-tieu-de">{tx("title")}</h2>
      <p role="status">{viec.conLai === 0 ? tx("xong") : tx("conLai", { so: viec.conLai })}</p>
      {han && <p className="muted">{han}</p>}
      <ul className="list-rows">
        <li className="list-row">
          <span>
            <strong>{tx("phieu.ten")}</strong>
            <span className="ten-phu">{viec.phieu === "submitted" ? `✓ ${tx("phieu.submitted")}` : tx(`phieu.${viec.phieu}`)}</span>
          </span>
          {viec.phieu !== "submitted" && <LienKet className="link-btn" href={hrefDangKy}>{tx(viec.phieu === "draft" ? "phieu.tiepTuc" : "phieu.batDau")}</LienKet>}
        </li>
        {viec.thuThach.map((t) => (
          <li key={t.id} className="list-row">
            <span>
              <strong>{tx("thuThach.ten", { clb: t.clb })}</strong>
              <span className="ten-phu">{t.trangThai === "nop" ? "✓ " : ""}{tx(`thuThach.${t.trangThai}`)}. {tx("thuThach.moDong", { mo: t.moLuc, dong: t.dongLuc })}</span>
            </span>
            {t.trangThai !== "chuaMo" && t.trangThai !== "quaHan" && (
              <LienKet className="link-btn" href={hrefThuThach(t.id)}>{tx(t.trangThai === "nop" ? "thuThach.xem" : "thuThach.vao")}</LienKet>
            )}
          </li>
        ))}
      </ul>
      {viec.quaHan > 0 && <p className="muted">{tx("quaHan", { so: viec.quaHan })}</p>}
    </section>
  );
}
