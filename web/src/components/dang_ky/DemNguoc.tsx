"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "@/i18n/dich";
import { demNguoc } from "@/lib/hoc_ky/phieu_dang_ky";

/** Một chữ số: khi đổi, số cũ trượt xuống và mờ đi, số mới trượt vào từ trên. Lần đầu mở trang thì đứng yên. */
function ChuSo({ so }: { so: string }) {
  const [x, setX] = useState<{ nay: string; cu: string | null }>({ nay: so, cu: null });
  if (x.nay !== so) setX({ nay: so, cu: x.nay });
  return (
    <span className="cs">
      {x.cu !== null && <span key={`ra-${x.cu}`} className="cs-ra">{x.cu}</span>}
      <span key={x.nay} className={x.cu !== null ? "cs-vao" : undefined}>{x.nay}</span>
    </span>
  );
}

/**
 * Đồng hồ tới hạn: ngày, giờ, phút trong ba ô đều nhau, luôn hai chữ số; `children` là giờ đóng và tình trạng phiếu.
 * Theo giờ máy chủ, đổi đúng lúc sang phút mới, không đếm giây. Hết hạn thì ẩn.
 */
export default function DemNguoc({ han, bayDau, children }: { han: string | null; /** Giờ máy chủ (ms) lúc dựng trang. */ bayDau: number; children: ReactNode }) {
  const t = useTranslations("dangKy");
  const [bay, setBay] = useState(bayDau);
  useEffect(() => {
    const cuoi = Date.parse(han ?? "");
    if (!Number.isFinite(cuoi)) return;
    const lech = bayDau - Date.now();
    let h: ReturnType<typeof setTimeout> | undefined;
    const nhip = () => {
      clearTimeout(h);
      const nay = Date.now() + lech, con = cuoi - nay;
      setBay(nay);
      if (con > 0) h = setTimeout(nhip, (con % 60_000) + 50);
    };
    const hienLai = () => { if (!document.hidden) nhip(); };
    nhip();
    document.addEventListener("visibilitychange", hienLai);
    return () => { clearTimeout(h); document.removeEventListener("visibilitychange", hienLai); };
  }, [han, bayDau]);
  const con = demNguoc(han, new Date(bay));
  if (!con) return null;
  return (
    <div className="dem-nguoc">
      <p className="visually-hidden">{t("dem.doc", con)}</p>
      <div className="dem-so" aria-hidden="true">
        {(["ngay", "gio", "phut"] as const).map((k) => (
          <div key={k} className={`dem-o dem-${k}`}>
            <strong>{[...String(con[k]).padStart(2, "0")].map((c, i, a) => <ChuSo key={a.length - i} so={c} />)}</strong>
            <span>{t.giu(`dem.${k}`, { n: con[k] })}</span>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
