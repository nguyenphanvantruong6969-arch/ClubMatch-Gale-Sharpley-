import { useTranslations } from "@/i18n/dich";
import ResultBlock from "@/components/ResultBlock";

const CLB = [["a", "SELECTIVE"], ["b", "LIMITED"], ["c", "FREE"]] as const;

/** PX9: hai màn hình thật của học sinh (phiếu xếp nguyện vọng và kết quả), cùng lớp CSS với cổng học sinh, dữ liệu mẫu. */
export default function XemTruocSanPham() {
  const t = useTranslations("home.preview");
  const tl = useTranslations("dangKy.loai");
  return (
    <div className="xem-truoc">
      <div className="xem-truoc-phieu">
        <h3>{t.giu("title")}</h3>
        <ol className="rank-list">
          {CLB.map(([k, loai], i) => (
            <li key={k} className="rank-row">
              <span className="rank-n" aria-hidden="true">{i + 1}</span>
              <span className="rank-name">
                {t.giu(k)}
                <span className={`chip chip-${loai.toLowerCase()}`}>{tl.giu(loai)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <ResultBlock />
    </div>
  );
}
