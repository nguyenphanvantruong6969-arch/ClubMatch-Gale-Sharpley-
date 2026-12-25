import type { ButtonHTMLAttributes, ReactNode } from "react";

export type NutKieu = "primary" | "secondary" | "ink" | "line";

/** Lớp CSS của nút, dùng được cho cả `<a>` / `<Link>` để liên kết trông như nút. */
export function lopNut(kieu: NutKieu = "primary", { block = false }: { block?: boolean } = {}) {
  return ["btn", `btn-${kieu}`, block ? "btn-block" : ""].filter(Boolean).join(" ");
}

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  kieu?: NutKieu;
  block?: boolean;
  /** Đang xử lý: nút bị khoá, vòng quay cạnh chữ (`.nut-cho`, chung với NutGui), giữ nguyên chiều rộng, trình đọc màn hình nghe `nhanDangXuLy`. */
  pending?: boolean;
  nhanDangXuLy?: string;
  children: ReactNode;
};

export default function Button({ kieu = "primary", block, pending = false, nhanDangXuLy, type = "button", disabled, onClick, children, ...rest }: Props) {
  // SL1: không có việc gì cho onClick thì không gắn hàm nào: trang dựng ở máy chủ mà nhận một hàm thì cả trang báo lỗi.
  // Đang xử lý: dùng aria-disabled (không `disabled`) để nút không mất focus bàn phím; chặn nhấp và gửi lặp.
  return (
    <button
      {...rest}
      type={type}
      className={lopNut(kieu, { block })}
      disabled={disabled}
      aria-disabled={pending || rest["aria-disabled"] || undefined}
      aria-busy={pending || undefined}
      onClick={pending ? (e) => e.preventDefault() : onClick}
    >
      {pending ? <span className="nut-chu"><span className="nut-cho" aria-hidden="true" />{children}</span> : children}
      <span className="visually-hidden" aria-live="polite">{pending ? nhanDangXuLy : ""}</span>
    </button>
  );
}
