import type { ReactNode, SVGProps } from "react";
import { useLocale } from "next-intl";
import { ngonNguKia } from "@/i18n/giu_cho";

/**
 * Chữ nằm trong hình SVG, bằng cả hai ngôn ngữ (NN3). `<text>` không chứa được ô giữ chỗ của `t.giu`, nên bản kia là một `<text>` thứ hai ở cùng chỗ, ẩn.
 * Bấm VI / EN thì giu_cho.css bật bản có sẵn, như mọi chữ khác. `f` trả về chữ của ngôn ngữ `l`: `f={(l) => t.o(l)("khoa")}`.
 */
export default function ChuHinh({ f, ...p }: { f: (l: string) => ReactNode } & Omit<SVGProps<SVGTextElement>, "ref">) {
  const l = useLocale(), chu = f(l), kia = f(ngonNguKia(l));
  if (chu === kia) return <text {...p}>{chu}</text>;
  return (
    <>
      <text {...p} data-l={l}>{chu}</text>
      <text {...p} className={`${p.className ?? ""} chu-bong`.trim()} data-l={ngonNguKia(l)} aria-hidden="true">{kia}</text>
    </>
  );
}
