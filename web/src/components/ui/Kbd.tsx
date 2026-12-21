import type { ReactNode } from "react";

/** Phím tắt, ví dụ `<Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>`. */
export default function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}
