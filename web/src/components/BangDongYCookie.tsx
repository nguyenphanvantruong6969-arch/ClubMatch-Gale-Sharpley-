"use client";

// CK1: hộp đồng ý cookie và đo lường. Hiện khi CHƯA có lựa chọn hợp lệ; nút «Cài đặt cookie» ở chân trang mở lại.
// Từ chối và chấp nhận cùng kiểu, cùng cỡ, cạnh nhau (không đẩy người dùng bấm «đồng ý»); không có ô nào được tick sẵn.
// Không chặn trang (không phải hộp thoại bắt buộc): người dùng vẫn đọc và dùng trang khi chưa trả lời, và khi đó đo lường tắt.
import { useTranslations } from "@/i18n/dich";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import {
  SU_KIEN_DONG_Y_DOI, SU_KIEN_MO_CAI_DAT, docDongY, ghiDongY,
} from "@/lib/dong_y_cookie/dong_y";

type Che = "an" | "tomTat" | "tuyChon";

export default function BangDongYCookie() {
  const t = useTranslations("ck");
  const [che, datChe] = useState<Che>("an");
  const [phanTich, datPhanTich] = useState(false);
  const [gpc, datGpc] = useState(false);
  const [daLuu, datDaLuu] = useState(false);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const moTuNut = useRef(false);
  const bang = useRef<HTMLElement>(null);

  useEffect(() => {
    // Đọc cookie và tín hiệu trình duyệt sau lần vẽ đầu (máy chủ không biết), nên dùng hẹn giờ 0 để không vẽ lệch khi hydrate.
    const dau = setTimeout(() => {
      const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
      datGpc(nav.globalPrivacyControl === true || nav.doNotTrack === "1" || nav.doNotTrack === "yes");
      const d = docDongY(document.cookie, Date.now());
      datPhanTich(d?.phanTich ?? false);
      if (!d) datChe("tomTat");
    }, 0);
    const mo = () => {
      moTuNut.current = true;
      const hienTai = docDongY(document.cookie, Date.now());
      datPhanTich(hienTai?.phanTich ?? false);
      datDaLuu(false);
      datChe("tuyChon");
    };
    window.addEventListener(SU_KIEN_MO_CAI_DAT, mo);
    return () => {
      clearTimeout(dau);
      window.removeEventListener(SU_KIEN_MO_CAI_DAT, mo);
    };
  }, []);

  // Mở từ chân trang thì đưa tiêu đề vào tầm đọc của trình đọc màn hình.
  useEffect(() => {
    if (che !== "an" && moTuNut.current) tieuDe.current?.focus();
  }, [che]);

  const luu = useCallback((pt: boolean) => {
    const d = { phanTich: pt, luc: Date.now() };
    document.cookie = ghiDongY(d, window.location.protocol === "https:");
    datPhanTich(pt);
    window.dispatchEvent(new CustomEvent(SU_KIEN_DONG_Y_DOI));
    datDaLuu(moTuNut.current);
    datChe("an");
    moTuNut.current = false;
  }, []);

  // SL1: bảng tóm tắt nằm sát đáy, đúng chỗ thanh nút của phiếu đăng ký và của bản chạy thử. Ghi chiều cao của nó vào `--cookie-cao`
  // để các thanh đó đứng ngay trên bảng (globals.css), không bị che. Phần cài đặt do người dùng tự mở nên không đẩy gì.
  useEffect(() => {
    const el = bang.current;
    if (che !== "tomTat" || !el) return;
    const goc = document.documentElement.style;
    const dat = () => goc.setProperty("--cookie-cao", `${el.offsetHeight}px`);
    dat();
    const theo = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(dat);
    theo?.observe(el);
    return () => { theo?.disconnect(); goc.removeProperty("--cookie-cao"); };
  }, [che]);

  // PX24: chọn xong là ẩn hẳn. Lời «đã lưu» chỉ dành cho trình đọc màn hình (mở từ chân trang), không chiếm chỗ trên trang.
  if (che === "an") return daLuu ? <p className="visually-hidden" role="status">{t.giu("daLuu")}</p> : null;
  return (
    <section ref={bang} className={che === "tomTat" ? "cookie-bar cookie-gon" : "cookie-bar"} aria-labelledby="ck-tieu-de">
      <div className="wrap cookie-in">
        <h2 id="ck-tieu-de" ref={tieuDe} tabIndex={-1}>
          {t.giu("tieuDe")}
        </h2>
        {che === "tomTat" ? (
          <p>{t.doan((t) => <>{t("tomTat")} {t("treEm")} {t.rich("chinhSach", { privacy: (c) => <Link href="/privacy">{c}</Link> })}</>)}</p>
        ) : (
          <>
            <p>{t.giu("moTa")}</p>
            <p className="muted small">{t.giu("treEm")}</p>
          </>
        )}
        {che === "tuyChon" && (
          <div className="cookie-loai">
            <label className="cookie-hang">
              <input type="checkbox" checked disabled />
              <span>
                <strong>{t.giu("thietYeu")}</strong>
                <span className="muted small">{t.giu("thietYeuMoTa")}</span>
              </span>
            </label>
            <label className="cookie-hang">
              <input
                type="checkbox"
                checked={phanTich && !gpc}
                disabled={gpc}
                onChange={(e) => datPhanTich(e.target.checked)}
              />
              <span>
                <strong>{t.giu("doLuong")}</strong>
                <span className="muted small">{gpc ? t.giu("gpc") : t.giu("doLuongMoTa")}</span>
              </span>
            </label>
          </div>
        )}
        {che === "tuyChon" && (
          <p className="muted small">{t.giu("chinhSach", { privacy: (c) => <Link href="/privacy">{c}</Link> })}</p>
        )}
        <div className="cookie-nut">
          <button type="button" className="btn btn-secondary" onClick={() => luu(false)}>
            {t.giu("tuChoi")}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => luu(!gpc)}>
            {t.giu("chapNhan")}
          </button>
          {che === "tomTat" ? (
            <button type="button" className="link-btn" onClick={() => datChe("tuyChon")}>
              {t.giu("tuyChon")}
            </button>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={() => luu(phanTich && !gpc)}>
              {t.giu("luu")}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
