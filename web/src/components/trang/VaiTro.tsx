import { useLocale } from "next-intl";
import { useTranslations } from "@/i18n/dich";
import { ngonNguKia } from "@/i18n/giu_cho";
import { Link } from "@/i18n/navigation";
import "./VaiTro.css";

/** Cỡ ảnh do scripts/chup-anh-san-pham.mjs sinh ra (chụp ở 2x). */
const CO = { dt: { width: 600, height: 1224 }, mt: { width: 1120, height: 672 } };
/** Mỗi ô một vai. Ảnh đầu đứng giữa; các ảnh sau nghiêng hai bên, hoặc đè lên góc khung máy tính. */
const VAI = [
  { khoa: "hs", toi: true, anh: [["hs-xem", "giua"], ["hs-chon", "trai"], ["hs-thu", "phai"]] },
  { khoa: "truong", toi: false, anh: [["truong-xep", "may"], ["truong-phieu", "goc"]] },
  { khoa: "gv", toi: true, anh: [["gv-diem-danh", "giua"], ["gv-clb", "trai"], ["gv-ds", "phai"]] },
  { khoa: "ph", toi: false, anh: [["ph-con", "giua"]] },
] as const;

/** TD3: góc nhìn của từng người trên thiết bị. Màn hình thật, dữ liệu mô phỏng. */
export default function VaiTro() {
  const t = useTranslations("home.vai"), l = useLocale(), kia = ngonNguKia(l);
  return (
    <>
      {VAI.map((v) => (
        <section key={v.khoa} className="vai-o" data-toi={v.toi || undefined} aria-labelledby={`vai-${v.khoa}`}>
          <h2 id={`vai-${v.khoa}`}>{t.giu(`${v.khoa}.ten`)}</h2>
          <p className="vai-loi">{t.giu(`${v.khoa}.loi`)}</p>
          <p className="vai-cach">{t.giu(`${v.khoa}.text`)}</p>
          {/* Hai bản ngôn ngữ của một ảnh chồng đúng một chỗ (NN3): bấm VI / EN thì ảnh đổi ngay, không xê dịch. */}
          <div className="quat" data-kieu={v.khoa === "truong" ? "may" : undefined}>
            {v.anh.map(([ten, cho]) => [l, kia].map((x) => (
              // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh đã đúng cỡ, không cần bộ tối ưu ảnh
              <img key={`${ten}-${x}`} src={`/anh-${ten}-${x}.png`} alt={x === l && (cho === "giua" || cho === "may") ? t(`${v.khoa}.anh`) : ""} {...CO[cho === "may" ? "mt" : "dt"]} loading="lazy" decoding="async" data-cho={cho} data-l={x} className={x === l ? undefined : "chu-bong"} />
            )))}
          </div>
        </section>
      ))}
      <div className="vai-cuoi">
        <p className="vai-ghi">{t.giu("ghiChu")}</p>
        <h2>{t.giu("moi")}</h2>
        <Link href="/demo" className="btn btn-secondary">{t.giu("thu")}</Link>
      </div>
    </>
  );
}
