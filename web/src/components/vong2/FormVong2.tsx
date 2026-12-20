import { getTranslations } from "next-intl/server";
import { guiVong2Action } from "@/app/[locale]/s/[org]/vong-2/actions";
import type { NgayVong2 } from "@/lib/phan_bo/vong2";

/** BS2: một buổi = một biểu mẫu. Các ô "Top 1..n" là danh sách thả xuống; ô trống bị bỏ; nộp lại sẽ thay danh sách cũ. */
export default async function FormVong2({ locale, org, termId, ngay, toiDa, dangMo }: {
  locale: string; org: string; termId: string; ngay: NgayVong2; toiDa: number; dangMo: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "bs2" });
  const o = Math.min(toiDa, Math.max(ngay.clb.length, 1));
  return (
    <section className="section" aria-labelledby={`v2-${ngay.day_id}`}>
      <h2 id={`v2-${ngay.day_id}`}>{ngay.label}</h2>
      {ngay.clb.length === 0 ? <p className="muted">{t("khongConCho")}</p> : (
        <form action={guiVong2Action}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="org" value={org} />
          <input type="hidden" name="term" value={termId} />
          <input type="hidden" name="buoi" value={ngay.day_id} />
          {Array.from({ length: o }, (_, i) => (
            <p key={i}>
              <label htmlFor={`v2-${ngay.day_id}-${i}`}>{t("thuTu", { so: i + 1 })} </label>
              <select id={`v2-${ngay.day_id}-${i}`} name="clb" defaultValue={ngay.da_chon[i] ?? ""} disabled={!dangMo}>
                <option value="">{t("khongChon")}</option>
                {ngay.clb.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </p>
          ))}
          {dangMo && <button type="submit" className="btn btn-primary">{t("nop")}</button>}
        </form>
      )}
    </section>
  );
}
