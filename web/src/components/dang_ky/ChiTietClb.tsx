"use client";
/**
 * F3/A3: nút "Chi tiết" cạnh mỗi thẻ CLB ở bước chọn, mở một hộp thoại (thẻ <dialog> gốc, showModal):
 * Escape đóng, focus trả về nút đã mở. Chỉ hiển thị; không đổi lựa chọn, nguyện vọng hay dữ liệu gửi đi.
 */
import { useTranslations } from "@/i18n/dich";
import { Fragment, useId, useRef } from "react";
import type { ClbDangKy } from "@/lib/hoc_ky/phieu_dang_ky";
import { chiTietClb } from "@/lib/dang_ky/chi_tiet";
import { datGocMo } from "@/lib/giao_dien/mo_tu_nut";
import { laChuDe } from "@/lib/xem_truoc/chu_de";

/** `xemTruoc`: trang đọc trước, không có lựa chọn để nói tới giờ thử thách; dòng số chỗ do nơi gọi đưa vào (null thì ẩn). */
export default function ChiTietClb({ clb, xemTruoc }: { clb: ClbDangKy; xemTruoc?: { soCho: { khoa: "soChoNhan" | "sucChua"; n: number } | null } }) {
  const t = useTranslations("dangKy.chiTiet");
  const tl = useTranslations("hocKy");
  const hop = useRef<HTMLDialogElement>(null);
  const nut = useRef<HTMLButtonElement>(null);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const ct = chiTietClb(clb);

  const mo = () => {
    const d = hop.current;
    if (!d || d.open) return;
    d.showModal();
    if (nut.current) datGocMo(d, nut.current);
    // Mở ở đầu nội dung: showModal tự đưa tiêu điểm tới nút Đóng ở cuối và cuộn xuống đó.
    tieuDe.current?.focus({ preventScroll: true });
    d.scrollTop = 0;
  };
  const dong = () => hop.current?.close();

  return (
    <>
      <button ref={nut} type="button" className="link-btn tile-more" aria-haspopup="dialog" aria-label={t("moNhan", { ten: ct.ten })} onClick={mo}>
        {/* NH3: trong phiếu đăng ký là nút tròn "i" ở cuối hàng; chữ vẫn đọc được cho trình đọc màn hình. */}
        {xemTruoc ? t.giu("mo") : <><span className="tile-i" aria-hidden="true">i</span><span className="visually-hidden">{t.giu("mo")}</span></>}
      </button>
      <dialog
        ref={hop}
        className="sheet"
        aria-labelledby={`${id}-ten`}
        onClose={() => nut.current?.focus()}
        onClick={(e) => { if (e.target === e.currentTarget) dong(); }}
      >
        <div className="sheet-body">
          <h2 ref={tieuDe} tabIndex={-1} id={`${id}-ten`} className="sheet-title">{ct.ten}</h2>
          <p><span className={`chip chip-${ct.loai.toLowerCase()}`}>{tl.giu(`loai.${ct.loai}` as never)}</span></p>
          <p className={ct.moTa ? undefined : "muted"}>{ct.moTa || t.giu("khongMoTa")}</p>
          <dl className="sheet-facts">
            {laChuDe(clb.chuDe) && clb.chuDe !== "khac" && (
              <>
                <dt>{t.giu("chuDe")}</dt>
                <dd>{tl.giu(`chuDe.ten.${clb.chuDe}` as never)}</dd>
              </>
            )}
            {ct.gioiThieu?.map((g) => (
              <Fragment key={g.khoa}>
                <dt>{t.giu(g.khoa)}</dt>
                <dd>{g.chu}</dd>
              </Fragment>
            ))}
            {!xemTruoc && (
              <>
                <dt>{t.giu("sucChua")}</dt>
                <dd>{ct.sucChuaPhong === null ? t.giu("khongRo") : t.giu("soCho", { n: ct.sucChuaPhong })}</dd>
              </>
            )}
            {xemTruoc?.soCho && (
              <>
                <dt>{t.giu(xemTruoc.soCho.khoa)}</dt>
                <dd>{t.giu("soCho", { n: xemTruoc.soCho.n })}</dd>
              </>
            )}
            {ct.tuyenChon && !xemTruoc && (
              <>
                <dt>{t.giu("thuThach")}</dt>
                <dd>{ct.thuThach && ct.thuThach !== "sauKhiChon" ? t.giu("khungGio", { mo: ct.thuThach.mo, dong: ct.thuThach.dong }) : t.giu("sauKhiChon")}</dd>
              </>
            )}
          </dl>
          <button type="button" className="link-btn" onClick={dong}>{t.giu("dong")}</button>
        </div>
      </dialog>
    </>
  );
}
