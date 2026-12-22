import { getTranslations } from "next-intl/server";
import HaiThanh from "@/components/phan_bo/HaiThanh";
import { CHO_TOI_DA, type NhuCau } from "@/lib/hoc_ky/nhu_cau";

/** CT2: số học sinh muốn vào một CLB và ô tăng chỗ (chỉ hiện ở giai đoạn Xem nhu cầu, CLB có giới hạn chỗ). */
export default async function TangCho({ locale, action, an, id, ten, cho, nhuCau }: {
  locale: string; action: (f: FormData) => Promise<void>; an: Record<string, string>; id: string; ten: string; cho: number; nhuCau?: NhuCau;
}) {
  const t = await getTranslations({ locale, namespace: "hocKy.nhuCau" });
  return (
    <div className="gy-nhu-cau">
      <p>{nhuCau ? t("dem", { nv1: nhuCau.nv1, chon: nhuCau.chon, cho }) : t("chuaCoSo", { cho })}</p>
      {nhuCau && <HaiThanh cho={cho} nv1={nhuCau.nv1} lon={Math.max(cho, nhuCau.nv1)} kieu={nhuCau.nv1 > cho ? "tang" : "giu"} />}
      {cho < CHO_TOI_DA && (
        <form action={action} className="form-row">
          {Object.entries({ ...an, id }).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <div className="field">
            <label htmlFor={`tc-${id}`}>{t("nhan")}<span className="visually-hidden"> {ten}</span></label>
            <input id={`tc-${id}`} name="cho" type="number" inputMode="numeric" required step={1} min={cho + 1} max={CHO_TOI_DA} defaultValue={cho + 1} />
          </div>
          <button className="btn btn-secondary" type="submit">{t("nut")}</button>
        </form>
      )}
    </div>
  );
}
