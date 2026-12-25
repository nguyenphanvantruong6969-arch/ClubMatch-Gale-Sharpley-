import type { ReactNode } from "react";
import NutGui from "@/components/ui/NutGui";
import { guiKhaoSatAction } from "@/app/[locale]/s/[org]/khao-sat/actions";
import { NHAN_XET_TOI_DA, type ClbKhaoSat } from "@/lib/phan_bo/khao_sat";

export type ChuKhaoSat = {
  hoi: ReactNode; diem: ReactNode[]; chonLai: ReactNode; co: ReactNode; khong: ReactNode; nhanXet: ReactNode; goiY: ReactNode;
  luu: ReactNode; daTraLoi: ReactNode; tieuDeClb: ReactNode;
};

/**
 * BS1: một biểu mẫu khảo sát cho MỘT CLB. Form HTML thường (không cần JavaScript); nút radio có nhãn chữ, không dựa vào màu.
 * Đã trả lời thì điền sẵn câu cũ và nút đổi thành "Sửa câu trả lời".
 */
export default function KhaoSatForm({ locale, org, termId, clb, tx, chinh = true }: {
  locale: string; org: string; termId: string; clb: ClbKhaoSat; tx: ChuKhaoSat; /** Chỉ một biểu mẫu mang nút chính. */ chinh?: boolean;
}) {
  const id = `ks-${clb.club_id}`;
  return (
    <form action={guiKhaoSatAction} className="section" aria-labelledby={`${id}-ten`}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="term" value={termId} />
      <input type="hidden" name="club" value={clb.club_id} />
      <h2 id={`${id}-ten`}>{tx.tieuDeClb}</h2>
      {clb.da_tra_loi && <p className="muted">✓ {tx.daTraLoi}</p>}
      <fieldset className="section">
        <legend>{tx.hoi}</legend>
        <div className="row-actions">
          {tx.diem.map((nhan, i) => (
            <label key={i} htmlFor={`${id}-hl-${i + 1}`}>
              <input type="radio" id={`${id}-hl-${i + 1}`} name="hai_long" value={i + 1} defaultChecked={clb.hai_long === i + 1} required />
              {" "}{i + 1}. {nhan}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="section">
        <legend>{tx.chonLai}</legend>
        <div className="row-actions">
          <label htmlFor={`${id}-cl-1`}>
            <input type="radio" id={`${id}-cl-1`} name="chon_lai" value="1" defaultChecked={clb.chon_lai === true} required /> {tx.co}
          </label>
          <label htmlFor={`${id}-cl-0`}>
            <input type="radio" id={`${id}-cl-0`} name="chon_lai" value="0" defaultChecked={clb.chon_lai === false} /> {tx.khong}
          </label>
        </div>
      </fieldset>
      <div className="field">
      <label htmlFor={`${id}-nx`}>{tx.nhanXet}</label>
      <textarea id={`${id}-nx`} name="nhan_xet" rows={3} maxLength={NHAN_XET_TOI_DA} defaultValue={clb.nhan_xet ?? ""} aria-describedby={`${id}-nx-g`} />
      <p id={`${id}-nx-g`} className="muted">{tx.goiY}</p>
      </div>
      <NutGui className={chinh ? "btn btn-primary" : "btn btn-secondary"}>{tx.luu}</NutGui>
    </form>
  );
}
