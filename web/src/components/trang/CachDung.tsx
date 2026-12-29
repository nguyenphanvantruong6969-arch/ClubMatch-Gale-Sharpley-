import { useLocale } from "next-intl";
import { useTranslations } from "@/i18n/dich";
import { ngonNguKia } from "@/i18n/giu_cho";

/** Bốn bước theo thứ tự dùng. Ảnh do scripts/chup-anh-san-pham.mjs chụp từ màn hình thật với dữ liệu mô phỏng. */
const BUOC = [
  { khoa: "chon", anh: "chon", may: "dt" },
  { khoa: "theoDoi", anh: "theo-doi", may: "mt" },
  { khoa: "xep", anh: "xep", may: "mt" },
  { khoa: "xem", anh: "xem", may: "dt" },
] as const;
const CO = { dt: { width: 600, height: 1224 }, mt: { width: 1120, height: 672 } };

/** TD2 (phản hồi người dùng thật, 2026-12-29): cách dùng ClubMatch, mỗi ô một lợi thế và một ảnh sản phẩm. */
export default function CachDung() {
  const t = useTranslations("home.dung"), l = useLocale(), kia = ngonNguKia(l);
  return (
    <ol className="dung-ds">
      {BUOC.map((b) => (
        <li key={b.khoa}>
          <h3>{t.giu(`${b.khoa}.term`)}</h3>
          <p className="dung-loi">{t.giu(`${b.khoa}.loi`)}</p>
          <p className="dung-cach">{t.giu(`${b.khoa}.text`)}</p>
          {/* Hai ảnh chồng một ô như chữ trong hình (NN3): bấm VI / EN thì ảnh đổi ngay, không xê dịch. */}
          <div className="dung-anh" data-may={b.may}>
            {[l, kia].map((x) => (
              // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh đã đúng cỡ, không cần bộ tối ưu ảnh
              <img key={x} src={`/anh-${b.anh}-${x}.png`} alt={x === l ? t(`${b.khoa}.anh`) : ""} {...CO[b.may]} loading="lazy" decoding="async" data-l={x} className={x === l ? undefined : "chu-bong"} />
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}
