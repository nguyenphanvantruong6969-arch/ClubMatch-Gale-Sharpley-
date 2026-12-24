import { getTranslations } from "next-intl/server";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { guiPhanHoiAction } from "@/app/[locale]/s/[org]/ket-qua/actions";
import { CAU_PHAN_HOI, type TraLoi } from "@/lib/phan_bo/phan_hoi";

/** C3: ba câu một chạm. Mỗi nút là một form nhỏ; nút đang chọn có `aria-pressed`. Đổi ý bằng cách chạm nút khác. */
export default async function PhanHoi({ locale, org, termId, traLoi }: { locale: string; org: string; termId: string; traLoi: TraLoi }) {
  const t = await getTranslations({ locale, namespace: "ketQua" });
  const xong = CAU_PHAN_HOI.every((c) => traLoi[c] !== null);
  return (
    <HangGap nhom="kq" ten={t("phanHoi.tieuDe")} tinhTrang={t("phanHoi.daTraLoi", { n: CAU_PHAN_HOI.filter((c) => traLoi[c] !== null).length, tong: CAU_PHAN_HOI.length })}>
      <p className="muted">{xong ? t("phanHoi.camOn") : t("phanHoi.moTa")}</p>
      {CAU_PHAN_HOI.map((c) => (
        <fieldset key={c} className="section">
          <legend>{t(`phanHoi.cau.${c}.hoi` as never)}</legend>
          <div className="row-actions">
            {[1, 2, 3].map((v) => (
              <form key={v} action={guiPhanHoiAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="org" value={org} />
                <input type="hidden" name="term" value={termId} />
                <input type="hidden" name="cau" value={c} />
                <input type="hidden" name="gia_tri" value={v} />
                <button type="submit" aria-pressed={traLoi[c] === v}
                  className={traLoi[c] === v ? "btn btn-primary btn-small" : "btn btn-secondary btn-small"}>
                  {t(`phanHoi.cau.${c}.${v}` as never)}
                </button>
              </form>
            ))}
          </div>
        </fieldset>
      ))}
    </HangGap>
  );
}
