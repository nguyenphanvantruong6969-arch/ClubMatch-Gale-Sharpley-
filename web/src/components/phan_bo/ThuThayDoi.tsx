"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import BangDoi, { type CotDoi, type DongDoi } from "@/components/phan_bo/BangDoi";
import Button from "@/components/ui/Button";
import DongCho from "@/components/ui/DongCho";

/** Kết quả đã dịch ở máy chủ: `loi` hoặc `cau` + bảng. */
export interface KqThu { loi?: string; cau?: string; dong?: DongDoi[]; cot?: CotDoi }

/** CT2: thử một thay đổi ngay tại chỗ, phần gợi ý bên trên giữ nguyên (như khung "Tự thử" của kiosk). */
export default function ThuThayDoi({ action, an, nhom, nhan }: {
  action: (truoc: KqThu | null, f: FormData) => Promise<KqThu>; an: Record<string, string>;
  nhom: { buoi: string; clb: { ma: string; ten: string }[] }[];
  nhan: Record<"tu" | "den" | "k" | "nut" | "ghiChu", ReactNode> & { chon: string; dang: string };
}) {
  const [kq, gui, dang] = useActionState(action, null);
  return (
    <>
      <form className="form-row gy-thu" action={gui} onSubmit={(e) => {
        // React xoá các ô sau khi `action` của form chạy xong; tự gửi để giữ lựa chọn, chỉnh rồi thử tiếp.
        e.preventDefault();
        if (dang) return;
        const f = new FormData(e.currentTarget);
        startTransition(() => gui(f));
      }}>
        {Object.entries(an).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        {(["tu", "den"] as const).map((k) => (
          <div key={k} className="field">
            <label htmlFor={`gy-${k}`}>{nhan[k]}</label>
            <select id={`gy-${k}`} name={k} required defaultValue="">
              <option value="" disabled>{nhan.chon}</option>
              {nhom.map((n) => <optgroup key={n.buoi} label={n.buoi}>{n.clb.map((c) => <option key={c.ma} value={c.ma}>{c.ten}</option>)}</optgroup>)}
            </select>
          </div>
        ))}
        <div className="field gy-k">
          <label htmlFor="gy-k">{nhan.k}</label>
          <input id="gy-k" name="k" type="number" inputMode="numeric" required min={1} max={999} step={1} defaultValue={1} />
        </div>
        <Button type="submit" kieu="secondary" pending={dang}>{nhan.nut}</Button>
      </form>
      <p><DongCho viec={nhan.dang} dang={dang}>{nhan.ghiChu}</DongCho></p>
      <div aria-live="polite" className="gy-thu-kq" aria-busy={dang || undefined}>
        {kq?.loi && <p className="field-error">{kq.loi}</p>}
        {kq?.cau && <p className="gy-ket-thu">{kq.cau}</p>}
        {kq?.dong && kq.dong.length > 0 && kq.cot && <BangDoi dong={kq.dong} cot={kq.cot} ten={kq.cau ?? ""} />}
      </div>
    </>
  );
}
