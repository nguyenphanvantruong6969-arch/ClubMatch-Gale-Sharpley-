// @vitest-environment jsdom
import { NextIntlClientProvider } from "next-intl";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import vi_ from "../messages/vi.json";
import VaoForm from "../src/components/vao/VaoForm";

// BT13 (luật L21): nút Vào luôn bấm được; bấm khi mã chưa đủ thì nói còn thiếu gì, và không gửi.
const may = vi.hoisted(() => ({ vao: vi.fn() }));
vi.mock("@/app/[locale]/vao/actions", () => ({ vaoBangMa: may.vao }));
vi.mock("@/components/TurnstileWidget", () => ({ default: () => null }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let goc: ReturnType<typeof createRoot> | null = null;
afterEach(() => { act(() => goc?.unmount()); document.body.innerHTML = ""; });

describe("BT13: vào bằng mã", () => {
  it("chưa nhập gì mà bấm Vào: nói cần nhập mã, đưa con trỏ vào ô, không gửi", async () => {
    const hop = document.body.appendChild(document.createElement("div"));
    goc = createRoot(hop);
    act(() => goc!.render(h(NextIntlClientProvider, { locale: "vi", messages: vi_ as never, children: h(VaoForm, { locale: "vi", siteKey: null }) })));
    const nut = hop.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(nut.disabled).toBe(false);
    await act(async () => { nut.click(); });
    expect(hop.querySelector('[aria-live="polite"]')!.textContent).toContain("Hãy nhập đủ mã");
    expect(document.activeElement).toBe(hop.querySelector('input[name="ma"]'));
    expect(may.vao).not.toHaveBeenCalled();
  });
});
