import NutGui from "@/components/ui/NutGui";
import { DAI_TOI_DA, O_GIOI_THIEU, type GioiThieu } from "@/lib/xem_truoc/du_lieu";

export type NhanGioiThieu = Record<"tieuDe" | "luuY" | "moTa" | "buoi_thuong_lam" | "can_chuan_bi" | "nguoi_phu_trach" | "luu", React.ReactNode>;

/** XT1: form ngắn của người phụ trách; gấp lại khi đã có chữ. `gon` (GV1, tên câu lạc bộ): sau kiểm tra trước thì luôn gấp và chữ nhẹ. */
export default function GioiThieuForm({ action, clubId, locale, org, moTa, gt, nhan, gon, chuDe }: {
  action: (f: FormData) => Promise<void>; clubId: string; locale: string; org: string; moTa: string; gt: GioiThieu | undefined; nhan: NhanGioiThieu; gon?: string;
  /** BT1: ô chọn chủ đề; thiếu khi không đọc được chủ đề đang lưu. */
  chuDe?: React.ReactNode;
}) {
  const daCo = !!moTa.trim() || O_GIOI_THIEU.some((k) => gt?.[k]?.trim());
  const o = (k: keyof typeof DAI_TOI_DA, chu: React.ReactNode, mac: string) => (
    <div className="field">
      <label htmlFor={`gt-${k}-${clubId}`}>{chu}</label>
      {k === "nguoi_phu_trach" ? (
        <input id={`gt-${k}-${clubId}`} name={k} type="text" maxLength={DAI_TOI_DA[k]} defaultValue={mac} />
      ) : (
        <textarea id={`gt-${k}-${clubId}`} name={k} rows={3} maxLength={DAI_TOI_DA[k]} defaultValue={mac} />
      )}
    </div>
  );
  return (
    <details className={gon ? "gy-mo gv-yen" : "gy-mo"} open={!gon && !daCo}>
      <summary>{nhan.tieuDe}{gon && <span className="visually-hidden"> {gon}</span>}</summary>
      <form action={action} className="form-grid">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="org" value={org} />
        <input type="hidden" name="clubId" value={clubId} />
        <p className="muted">{nhan.luuY}</p>
        {chuDe}
        {o("mo_ta", nhan.moTa, moTa)}
        {O_GIOI_THIEU.map((k) => <div key={k}>{o(k, nhan[k], gt?.[k] ?? "")}</div>)}
        <div className="row-actions"><NutGui className="btn btn-secondary">{nhan.luu}</NutGui></div>
      </form>
    </details>
  );
}
