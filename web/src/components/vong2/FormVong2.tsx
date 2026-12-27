import NutGui from "@/components/ui/NutGui";
import TrangThaiBuoi from "./TrangThaiBuoi";
import { getTranslations } from "@/i18n/dich_may_chu";
import { guiVong2Action } from "@/app/[locale]/s/[org]/vong-2/actions";
import type { NgayVong2, PhamViVong2 } from "@/lib/phan_bo/vong2";

/**
 * BS2 / T1-5: một buổi = một biểu mẫu. Các ô "Nguyện vọng 1..n" là danh sách thả xuống; ô trống bị bỏ; nộp lại sẽ thay danh sách cũ.
 * chua_co_cho: tối đa `toiDa` (5) ô. doi_clb: một ô cho mỗi CLB đang mở (không giới hạn 5), kèm CLB em đang học; không hiện số chỗ.
 */
export default async function FormVong2({ locale, org, termId, ngay, toiDa, dangMo, phamVi = "chua_co_cho", chinh = true, nhieuBuoi = false }: {
  locale: string; org: string; termId: string; ngay: NgayVong2; toiDa: number | null; dangMo: boolean; phamVi?: PhamViVong2; /** Chỉ biểu mẫu đầu trang mang nút chính. */ chinh?: boolean; /** SV1: có hơn một buổi thì nút phải gọi tên buổi. */ nhieuBuoi?: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "bs2" });
  const doi = phamVi === "doi_clb";
  const o = Math.max(1, toiDa === null ? ngay.clb.length : Math.min(toiDa, Math.max(ngay.clb.length, 1)));
  const id = `${doi ? "dc" : "v2"}-${ngay.day_id}`;
  return (
    <section className="section" aria-labelledby={id}>
      <h2 id={id}>{ngay.label}</h2>
      {doi && (
        <p>{ngay.clb_hien_tai ? t.giu("doiClb.dangHoc", { clb: ngay.clb_hien_tai.name }) : t.giu("doiClb.daNha")}</p>
      )}
      {ngay.clb.length === 0 ? <p className="muted">{doi ? t.giu("doiClb.khongMo") : t.giu("khongConCho")}</p> : (
        <form action={guiVong2Action} className="form-grid d-chon" key={ngay.da_chon.join(",")}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="org" value={org} />
          <input type="hidden" name="term" value={termId} />
          <input type="hidden" name="buoi" value={ngay.day_id} />
          <input type="hidden" name="pham_vi" value={phamVi} />
          {/* SV1: mỗi buổi lưu riêng, nên mỗi buổi tự nói đã lưu hay chưa. */}
          {dangMo && (ngay.da_chon.length > 0
            ? <TrangThaiBuoi daLuu={ngay.da_chon.filter((x) => ngay.clb.some((c) => c.id === x)).slice(0, o)} roi={t.giu("daLuuBuoi")} doi={t.giu("doiChuaLuu")} />
            : <p><strong>{t.giu("chuaLuuBuoi")}</strong></p>)}
          {Array.from({ length: o }, (_, i) => (
            <p key={i} className="field">
              <label htmlFor={`${id}-${i}`}>{t.giu("thuTu", { so: i + 1 })}</label>
              <select id={`${id}-${i}`} name="clb" defaultValue={ngay.da_chon[i] ?? ""} disabled={!dangMo}>
                <option value="">{t("khongChon")}</option>
                {ngay.clb.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </p>
          ))}
          {dangMo && <NutGui className={chinh ? "btn btn-primary" : "btn btn-secondary"}>{nhieuBuoi ? t.giu(doi ? "doiClb.nopBuoi" : "nopBuoi", { buoi: ngay.label }) : doi ? t.giu("doiClb.nop") : t.giu("nop")}</NutGui>}
          {dangMo && doi && <p className="muted">{t.giu("doiClb.rangBuoc")}</p>}
        </form>
      )}
    </section>
  );
}
