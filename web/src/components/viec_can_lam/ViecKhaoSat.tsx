import LienKet from "@/components/LienKet";
import type { MucKhaoSat } from "@/lib/viec_can_lam/khao_sat";

type Dich = (khoa: string, tham?: Record<string, string | number>) => string;

/** BS1: mục "Khảo sát tuần 3" trong Việc cần làm. Chỉ trình bày; chữ đã dịch nhận qua `tx`. Xong rồi thì hiện ✓ và vẫn cho sửa. */
export default function ViecKhaoSat({ muc, href, tx }: { muc: MucKhaoSat; href: string; tx: Dich }) {
  if (!muc.hien) return null;
  const xong = muc.conLai === 0;
  return (
    <section className="section" aria-labelledby="viec-khao-sat">
      <h2 id="viec-khao-sat">{tx("viec.tieuDe")}</h2>
      <ul className="portal-list">
        <li>
          <strong>{tx("viec.ten")}</strong>
          <p className="muted">{xong ? `✓ ${tx("viec.xong")}` : tx("viec.conLai", { so: muc.conLai })}</p>
          <LienKet className={xong ? "link-btn" : "btn btn-secondary"} href={href}>{tx(xong ? "viec.sua" : "viec.lam")}</LienKet>
        </li>
      </ul>
    </section>
  );
}
