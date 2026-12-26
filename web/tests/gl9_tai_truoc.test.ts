// @vitest-environment jsdom
// GL9: liên kết không tải trước khi trang vừa mở; rê chuột, focus hoặc chạm thì mới bật lại prefetch.
import { act, createElement, createRef, type ComponentType, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { join } from "node:path";
import { Link } from "../src/components/LienKetNgonNgu";
import { LienKetThuong } from "../src/components/LienKetYDinh";
import LienKet from "../src/components/LienKet";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// `children` đi qua đối số thứ ba (luật react/no-children-prop); kiểu của provider đòi nó trong props.
const Khung = NextIntlClientProvider as ComponentType<{ locale: string; messages: object; children?: ReactNode }>;

const daNhan: Record<string, unknown>[] = [];
vi.mock("next/link", async () => {
  const { createElement: h } = await import("react");
  return {
    default: ({ prefetch, onNavigate, ...p }: Record<string, unknown>) => {
      daNhan.push({ prefetch, onNavigate });
      return h("a", p);
    },
  };
});

const suKien = {
  "rê chuột": () => new MouseEvent("pointerover", { bubbles: true }),
  focus: () => new FocusEvent("focusin", { bubbles: true }),
  chạm: () => new Event("touchstart", { bubbles: true }),
};

const ca: [string, ComponentType<Record<string, unknown>>][] = [
  ["Link (next-intl)", Link as never],
  ["LienKetThuong", LienKetThuong as never],
  ["LienKet", LienKet as never],
];

describe.each(ca)("%s", (_ten, Lk) => {
  it.each(Object.entries(suKien))("không tải trước lúc mở; %s thì bật, giữ nguyên thuộc tính và ref", (loai, tao) => {
    const goc = document.body.appendChild(document.createElement("div"));
    const root = createRoot(goc);
    const goi = vi.fn();
    const ref = createRef<HTMLAnchorElement>();
    const prop = { onPointerEnter: goi, onFocus: goi, onTouchStart: goi };
    act(() =>
      root.render(
        createElement(Khung, { locale: "vi", messages: {} }, createElement(Lk, { href: "/research", className: "btn-primary", ref, ...prop }, "chu")),
      ),
    );
    const a = goc.querySelector("a")!;
    expect(daNhan.at(-1)!.prefetch).toBe(false);
    expect(a.className).toBe("btn-primary");
    expect(a.textContent).toBe("chu");
    expect(ref.current).toBe(a);
    act(() => void a.dispatchEvent(tao()));
    expect(daNhan.at(-1)!.prefetch, loai).not.toBe(false);
    expect(goi).toHaveBeenCalled();
    act(() => root.unmount());
    goc.remove();
  });
});

it("chỉ hai tệp LienKetYDinh, LienKetNgonNgu dùng thẳng next/link hay createNavigation để tạo liên kết", () => {
  const src = join(__dirname, "../src");
  const sai = (readdirSync(src, { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f) && !/LienKet(YDinh|NgonNgu)\.tsx$/.test(f))
    .filter((f) => /from "next\/link"|\bLink\b[^\n]*=\s*createNavigation/.test(readFileSync(join(src, f), "utf8")));
  expect(sai).toEqual([]);
});
