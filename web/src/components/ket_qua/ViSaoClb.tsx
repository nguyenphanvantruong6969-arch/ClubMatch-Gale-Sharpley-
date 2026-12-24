import { useTranslations } from "next-intl";
import type { DongKetQua } from "@/lib/phan_bo/cua_toi";
import { duongDi } from "@/lib/phan_bo/duong_di";
import { soGon } from "@/lib/phan_bo/ly_do";
import "./ViSaoClb.css";

/**
 * PX6: thẻ «Vì sao bạn vào câu lạc bộ này?». Server component: chỉ dựng chữ từ `duongDi(dong)`, tức là từ dòng kết quả
 * của chính học sinh mà trang đã đọc dưới RLS. Không truy vấn thêm, không chạy lại xếp chỗ.
 */
export default function ViSaoClb({ dong, tenClb, khongTieuDe = false }: {
  dong: DongKetQua; tenClb: (id: string | null) => string; /** Nơi gọi đã có tên (hàng gấp). */ khongTieuDe?: boolean;
}) {
  const t = useTranslations("px6");
  const d = duongDi(dong);
  if (d.buoc.length === 0) return null;
  const tt = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  return (
    <div className="notice-item px6" role="group" aria-labelledby={khongTieuDe ? undefined : `px6-${dong.day_id}`}>
      {!khongTieuDe && <h3 id={`px6-${dong.day_id}`}>{t("tieuDe")}</h3>}
      <p className="muted">{t("lede")}</p>
      <ol className="px6-path">
        {d.buoc.map((b) => {
          const co = b.kieu === "diem" ? b.chuan !== null && b.diem !== null : b.kieu === "bocTham" ? b.soBocTham !== null : b.kieu === "chuaDat" ? b.chuan !== null : true;
          const khoa = !co && b.kieu === "diem" ? "diemKhongSo" : !co && b.kieu === "bocTham" ? "bocThamKhongSo" : !co && b.kieu === "chuaDat" ? "chuaDatKhongSo" : b.kieu === "vao" && b.rank === null ? "vaoKhongHang" : b.kieu;
          return (
            <li key={`${b.club}-${b.rank ?? "x"}`} className={`px6-step px6-${b.kieu}`} aria-current={b.kieu === "vao" || b.kieu === "tuDo" ? "step" : undefined}>
              {tt(`buoc.${khoa}`, {
                nv: b.rank ?? 0, clb: tenClb(b.club), chuan: soGon(b.chuan), diem: soGon(b.diem), n: b.n ?? 0, k: b.k ?? 0, so: b.soBocTham ?? 0,
              })}
              {b.viTriCho ? <> {tt("cho", { vt: b.viTriCho })}</> : null}
            </li>
          );
        })}
      </ol>
      <p className="muted px6-note">{t("ghiChu")}</p>
    </div>
  );
}
