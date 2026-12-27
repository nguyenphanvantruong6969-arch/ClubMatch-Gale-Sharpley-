// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { NextIntlClientProvider } from "next-intl";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import ts from "typescript";
import { afterEach, describe, expect, it, vi } from "vitest";
import vi_ from "../messages/vi.json";
import NhapDanhSach, { type ChuNhap } from "../src/components/thanh_vien/NhapDanhSach";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let goc: ReturnType<typeof createRoot> | null = null;
afterEach(() => { act(() => goc?.unmount()); document.body.innerHTML = ""; });

const tsx = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? tsx(p) : p.endsWith(".tsx") ? [p] : []; });

describe("BT16: hai tầng ẩn hiện là tối đa (L25)", () => {
  it("không ô gập nào chứa một ô gập khác, kể cả qua thành phần con", () => {
    const tep = tsx(join(__dirname, "..", "src"));
    const coGap = new Set(["details", "HangGap"]);
    // thành phần có ô gập bên trong thì cũng không được đặt trong một ô gập
    for (const f of tep) if (/<details\b|<HangGap\b/.test(readFileSync(f, "utf8"))) coGap.add(f.split("/").pop()!.replace(".tsx", ""));
    const loi: string[] = [];
    for (const f of tep) {
      const sf = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const di = (n: ts.Node, trong: boolean) => {
        const mo = ts.isJsxElement(n) ? n.openingElement : ts.isJsxSelfClosingElement(n) ? n : null;
        const ten = mo?.tagName.getText(sf) ?? "";
        if (trong && coGap.has(ten)) loi.push(`${f}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} <${ten}>`);
        ts.forEachChild(n, (c) => di(c, trong || ten === "details" || ten === "HangGap"));
      };
      di(sf, false);
    }
    expect(loi).toEqual([]);
  });
});

describe("BT16: nút đang chờ dữ liệu vẫn bấm được và nói còn thiếu gì (L22)", () => {
  it("nhập danh sách: chưa dán gì mà bấm Xem trước", async () => {
    const goi = vi.fn();
    const chu = { ...(vi_.thanhVien.nhap as unknown as ChuNhap), loiMa: {} };
    const hop = document.body.appendChild(document.createElement("div"));
    goc = createRoot(hop);
    act(() => goc!.render(h(NextIntlClientProvider, { locale: "vi", messages: vi_ as never, children: h(NhapDanhSach, { orgId: "o", chu, kia: chu, hanhDong: goi }) })));
    const nut = [...hop.querySelectorAll("button")].find((b) => b.textContent?.includes(chu.xemTruoc))!;
    expect(nut.disabled).toBe(false);
    await act(async () => { nut.click(); });
    expect(hop.querySelector('[role="alert"]')!.textContent).toContain(chu.chuaCoGi);
    expect(document.activeElement).toBe(hop.querySelector("#dan"));
    expect(goi).not.toHaveBeenCalled();
  });
});
