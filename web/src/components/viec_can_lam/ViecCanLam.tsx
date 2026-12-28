import type { Dich } from "@/i18n/giu_cho";
import LienKet from "@/components/LienKet";
import TrangThai from "@/components/ui/TrangThai";
import type { ViecCanLam as Viec } from "@/lib/viec_can_lam/tong_hop";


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
      <h2 id="viec-can-lam-tieu-de">{tx.giu("title")}</h2>
      <p role="status">{viec.conLai === 0 ? tx.giu("xong") : tx.giu("conLai", { so: viec.conLai })}</p>
      {han && <p className="han">{han}</p>}
      <ul className="list-rows">
        <li className="list-row">
          <span>
            <strong>{tx.giu("phieu.ten")}</strong>
            <span className="ten-phu">{tx.ghep((tx) => viec.phieu === "submitted" ? `✓ ${tx("phieu.submitted")}` : tx(`phieu.${viec.phieu}`))}</span>
          </span>
          {viec.phieu !== "submitted" && <LienKet className="link-btn" href={hrefDangKy}>{tx.giu(viec.phieu === "draft" ? "phieu.tiepTuc" : "phieu.batDau")}</LienKet>}
        </li>
        {viec.thuThach.map((t) => (
          <li key={t.id} className="list-row">
            <span>
              <strong>{tx.giu("thuThach.ten", { clb: t.clb })}</strong>
              <span className="ten-phu">{tx.ghep((tx) => `${t.trangThai === "nop" ? "✓ " : ""}${tx(`thuThach.${t.trangThai}`)}. ${tx("thuThach.moDong", { mo: t.moLuc, dong: t.dongLuc })}`)}</span>
            </span>
            {t.trangThai !== "chuaMo" && t.trangThai !== "quaHan" && (
              <LienKet className="link-btn" href={hrefThuThach(t.id)}>{tx.giu(t.trangThai === "nop" ? "thuThach.xem" : "thuThach.vao")}</LienKet>
            )}
          </li>
        ))}
      </ul>
      {viec.quaHan > 0 && <p className="notice notice-canh notice-td tt-gon"><TrangThai kieu="canh">{tx.giu("quaHan", { so: viec.quaHan })}</TrangThai></p>}
    </section>
  );
}
