import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "@/i18n/dich_may_chu";
import HaiThanh from "@/components/phan_bo/HaiThanh";
import { CHO_TOI_DA, type NhuCau } from "@/lib/hoc_ky/nhu_cau";

/** CT2: số học sinh muốn vào một CLB và ô tăng chỗ (chỉ hiện ở giai đoạn Xem nhu cầu, CLB có giới hạn chỗ). */
export default async function TangCho({ locale, action, an, id, ten, cho, nhuCau, gap = false }: {
  locale: string; action: (f: FormData) => Promise<void>; an: Record<string, string>; id: string; ten: string; cho: number; nhuCau?: NhuCau;
  /** GG1: trang nhiều câu lạc bộ thì ô nhập (và hai thanh) gấp lại, con số vẫn hiện; mặc định mở như cũ. */
  gap?: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "hocKy.nhuCau" });
  const thanh = nhuCau && <HaiThanh cho={cho} nv1={nhuCau.nv1} lon={Math.max(cho, nhuCau.nv1)} kieu={nhuCau.nv1 > cho ? "tang" : "giu"} />;
  const bieuMau = cho < CHO_TOI_DA && (
    <form action={action} className="form-row">
      {Object.entries({ ...an, id }).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="field">
        <label htmlFor={`tc-${id}`}>{t.giu("nhan")}<span className="visually-hidden"> {ten}</span></label>
        <input id={`tc-${id}`} name="cho" type="number" className="be-so" inputMode="numeric" required step={1} min={cho + 1} max={CHO_TOI_DA} defaultValue={cho + 1} />
      </div>
      <NutGui className="link-btn">{t.giu("nut")}</NutGui>
    </form>
  );
  const cau = nhuCau ? t.giu("dem", { nv1: nhuCau.nv1, chon: nhuCau.chon, cho }) : t.giu("chuaCoSo", { cho });
  return (
    <div className="gy-nhu-cau">
      {/* Nhiều người chọn đầu tiên hơn số chỗ: chữ đậm, không cần mở mới thấy. */}
      <p>{gap && nhuCau && nhuCau.nv1 > cho ? <strong>{cau}</strong> : cau}</p>
      {gap ? bieuMau && (
        <details className="gy-mo">
          <summary>{t.giu("tang")}<span className="visually-hidden"> {ten}</span></summary>
          {thanh}
          {bieuMau}
        </details>
      ) : <>{thanh}{bieuMau}</>}
    </div>
  );
}
