// @vitest-environment jsdom
// PX26: đổi ngôn ngữ (hoặc đi tới trang đã tải sẵn) không được làm mất giao diện Sáng / Đêm đang chọn.
import { readFileSync } from "node:fs";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import GiuCheDo from "../src/components/GiuCheDo";
import { ghiCheDo, MAU_THANH, type CheDo } from "../src/lib/giao_dien/che_do";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
/** Như lúc trang tải sẵn được đưa vào: máy chủ đã vẽ <html> theo cookie CŨ. */
function trangCu(che: CheDo) {
  document.documentElement.dataset.theme = che;
  document.head.innerHTML = `<meta name="theme-color" content="${MAU_THANH[che]}">`;
}
const mau = () => document.querySelector('meta[name="theme-color"]')!.getAttribute("content");
const ve = (key: string) => act(async () => root.render(createElement(GiuCheDo, { key })));

beforeEach(() => {
  const goc = document.createElement("div");
  document.body.append(goc);
  root = createRoot(goc);
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = "";
  document.cookie = "cm_theme=; Path=/; Max-Age=0";
});

describe("PX26 giữ giao diện khi đổi ngôn ngữ", () => {
  for (const [chon, cu] of [["dark", "light"], ["light", "dark"]] as const) {
    it(`đang chọn ${chon}, trang mới vẽ sẵn ${cu}: vẫn là ${chon}, cả màu thanh địa chỉ`, async () => {
      document.cookie = ghiCheDo(chon);
      trangCu(chon);
      await ve("vi");
      trangCu(cu);
      await ve("en");
      expect(document.documentElement.dataset.theme).toBe(chon);
      expect(mau()).toBe(MAU_THANH[chon]);
    });
  }
  it("chưa chọn gì thì vẫn là sáng", async () => {
    trangCu("light");
    await ve("vi");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
  it("layout của mọi trang có gắn GiuCheDo", () => {
    expect(readFileSync("src/app/[locale]/layout.tsx", "utf8")).toContain("<GiuCheDo />");
  });
});
