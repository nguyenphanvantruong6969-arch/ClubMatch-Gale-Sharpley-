import NutGui from "@/components/ui/NutGui";
import { getTranslations } from "next-intl/server";
import { guiVong2Action } from "@/app/[locale]/s/[org]/vong-2/actions";
import type { NgayVong2, PhamViVong2 } from "@/lib/phan_bo/vong2";

/**
 * BS2 / T1-5: một buổi = một biểu mẫu. Các ô "Nguyện vọng 1..n" là danh sách thả xuống; ô trống bị bỏ; nộp lại sẽ thay danh sách cũ.
 * chua_co_cho: tối đa `toiDa` (5) ô. doi_clb: một ô cho mỗi CLB đang mở (không giới hạn 5), kèm CLB em đang học; không hiện số chỗ.
 */
export default async function FormVong2({ locale, org, termId, ngay, toiDa, dangMo, phamVi = "chua_co_cho", chinh = true }: {
  locale: string; org: string; termId: string; ngay: NgayVong2; toiDa: number | null; dangMo: boolean; phamVi?: PhamViVong2; /** Chỉ biểu mẫu đầu trang mang nút chính. */ chinh?: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "bs2" });
  const doi = phamVi === "doi_clb";
  const o = Math.max(1, toiDa === null ? ngay.clb.length : Math.min(toiDa, Math.max(ngay.clb.length, 1)));
  const id = `${doi ? "dc" : "v2"}-${ngay.day_id}`;
  return (
    <section className="section" aria-labelledby={id}>
      <h2 id={id}>{ngay.label}</h2>
      {doi && (
        <p>{ngay.clb_hien_tai ? t("doiClb.dangHoc", { clb: ngay.clb_hien_tai.name }) : t("doiClb.daNha")}</p>
      )}
      {ngay.clb.length === 0 ? <p className="muted">{doi ? t("doiClb.khongMo") : t("khongConCho")}</p> : (
        <form action={guiVong2Action} className="form-grid d-chon">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="org" value={org} />
          <input type="hidden" name="term" value={termId} />
          <input type="hidden" name="buoi" value={ngay.day_id} />
          <input type="hidden" name="pham_vi" value={phamVi} />
          {Array.from({ length: o }, (_, i) => (
            <p key={i} className="field">
              <label htmlFor={`${id}-${i}`}>{t("thuTu", { so: i + 1 })}</label>
              <select id={`${id}-${i}`} name="clb" defaultValue={ngay.da_chon[i] ?? ""} disabled={!dangMo}>
                <option value="">{t("khongChon")}</option>
                {ngay.clb.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </p>
          ))}
          {dangMo && <NutGui className={chinh ? "btn btn-primary" : "btn btn-secondary"}>{doi ? t("doiClb.nop") : t("nop")}</NutGui>}
          {dangMo && doi && <p className="muted">{t("doiClb.rangBuoc")}</p>}
        </form>
      )}
    </section>
  );
}
