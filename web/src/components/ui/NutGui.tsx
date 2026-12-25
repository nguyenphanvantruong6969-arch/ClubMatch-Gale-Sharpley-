"use client";

import { useEffect, useState, type ButtonHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";

/** Tên sự kiện để `BaoDangXuLy` (ở layout gốc) đọc «Đang xử lý» cho trình đọc màn hình. */
export const SU_KIEN_CHO = "cm:dang-xu-ly";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  /** Nút nằm ngoài <form>, hoặc biểu mẫu tự quản: truyền trạng thái đang chạy vào đây. */
  dang?: boolean;
  type?: "submit" | "button";
};

/**
 * PX30 (luật L2): nút gửi dùng chung cho mọi biểu mẫu gọi máy chủ. Ba trạng thái: sẵn sàng, đang xử lý, xong (trang báo kết quả).
 * - Đang xử lý: vòng quay cạnh chữ, chữ và kích thước giữ nguyên, bấm lần nữa không gửi thêm. Chỉ nút vừa bấm có vòng quay.
 * - Dùng `aria-disabled` chứ không `disabled`, để nút không mất focus bàn phím.
 * - Script chưa tải xong thì vẫn là một nút gửi bình thường của trình duyệt.
 * Muốn đổi kiểu dấu chờ: sửa `.nut-cho` trong ui.css, một chỗ cho cả app. Không dùng cho biểu mẫu lọc / tìm (GET): `DangMo` lo.
 */
export default function NutGui({ dang, type = "submit", onClick, children, ...con }: Props) {
  const { pending } = useFormStatus();
  const dangChay = dang ?? pending;
  const [vuaBam, setVuaBam] = useState(false);
  const [truoc, setTruoc] = useState(dangChay);
  if (truoc !== dangChay) {
    setTruoc(dangChay);
    if (!dangChay) setVuaBam(false);
  }
  const quay = dangChay && (dang !== undefined || vuaBam);
  useEffect(() => {
    if (!quay) return;
    document.dispatchEvent(new CustomEvent(SU_KIEN_CHO, { detail: true }));
    return () => { document.dispatchEvent(new CustomEvent(SU_KIEN_CHO, { detail: false })); };
  }, [quay]);
  return (
    <button
      {...con}
      type={type}
      aria-disabled={dangChay || con["aria-disabled"] || undefined}
      aria-busy={quay || undefined}
      onClick={(e) => {
        if (dangChay) return e.preventDefault();
        // Biểu mẫu còn thiếu thì trình duyệt không gửi: chưa coi là vừa bấm.
        const f = e.currentTarget.form;
        if (!f || e.currentTarget.formNoValidate || f.matches(":valid")) setVuaBam(true);
        onClick?.(e);
      }}
    >
      {quay ? <span className="nut-chu"><span className="nut-cho" aria-hidden="true" />{children}</span> : children}
    </button>
  );
}
