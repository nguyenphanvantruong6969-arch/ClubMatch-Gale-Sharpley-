import type { ButtonHTMLAttributes, ReactNode } from "react";

export type NutKieu = "primary" | "secondary" | "ink" | "line";

/** Lớp CSS của nút, dùng được cho cả `<a>` / `<Link>` để liên kết trông như nút. */
export function lopNut(kieu: NutKieu = "primary", { nho = false, block = false }: { nho?: boolean; block?: boolean } = {}) {
  return ["btn", `btn-${kieu}`, nho ? "btn-small" : "", block ? "btn-block" : ""].filter(Boolean).join(" ");
}

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  kieu?: NutKieu;
  nho?: boolean;
  block?: boolean;
  /** Đang xử lý: nút bị khoá, giữ nguyên chiều rộng, trình đọc màn hình nghe `nhanDangXuLy`. */
  pending?: boolean;
  nhanDangXuLy?: string;
  children: ReactNode;
};

export default function Button({ kieu = "primary", nho, block, pending = false, nhanDangXuLy, type = "button", disabled, children, ...rest }: Props) {
  return (
    <button {...rest} type={type} className={lopNut(kieu, { nho, block })} disabled={disabled || pending} aria-busy={pending || undefined}>
      {children}
      {pending && nhanDangXuLy ? <span className="visually-hidden" role="status">{nhanDangXuLy}</span> : null}
    </button>
  );
}
