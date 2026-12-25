import type { Dich } from "@/i18n/giu_cho";
import LienKet from "@/components/LienKet";
import type { MucKhaoSat } from "@/lib/viec_can_lam/khao_sat";


/** BS1: mục "Khảo sát tuần 3" trong Việc cần làm. Chỉ trình bày; chữ đã dịch nhận qua `tx`. Xong rồi thì hiện ✓ và vẫn cho sửa. */
export default function ViecKhaoSat({ muc, href, tx }: { muc: MucKhaoSat; href: string; tx: Dich }) {
  if (!muc.hien) return null;
  const xong = muc.conLai === 0;
  return (
    <section className="section" aria-labelledby="viec-khao-sat">
      <h2 id="viec-khao-sat">{tx.giu("viec.tieuDe")}</h2>
      <ul className="portal-list">
        <li>
          <strong>{tx.giu("viec.ten")}</strong>
          <p className="muted">{tx.ghep((tx) => xong ? `✓ ${tx("viec.xong")}` : tx("viec.conLai", { so: muc.conLai }))}</p>
          <LienKet className={xong ? "link-btn" : "btn btn-secondary"} href={href}>{tx.giu(xong ? "viec.sua" : "viec.lam")}</LienKet>
        </li>
      </ul>
    </section>
  );
}
