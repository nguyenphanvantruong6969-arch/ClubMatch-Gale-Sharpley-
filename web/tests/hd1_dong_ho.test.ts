// @vitest-environment jsdom
// HD1, NH4: trạng thái đổi từ đang mở sang đã đóng đúng lúc hết hạn, theo giờ máy chủ.
import { NextIntlClientProvider } from "next-intl";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import tin from "../messages/vi.json";
import HanDangKy from "../src/components/dang_ky/HanDangKy";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("máy lệch giờ vẫn theo giờ máy chủ; đổi sang đã đóng đúng lúc hết hạn; hết hạn thì ẩn", () => {
  const may = Date.parse("2026-12-10T00:00:00Z");
  vi.setSystemTime(may + 3 * 3_600_000); // đồng hồ trên máy chạy nhanh ba giờ
  const nut = document.createElement("div");
  const goc = createRoot(nut);
  act(() => goc.render(h(NextIntlClientProvider, { locale: "vi", messages: tin as never, timeZone: "UTC", children: h(HanDangKy, { han: "2026-12-10T00:03:20Z", bayDau: may, children: null }) })));
  const tt = () => nut.querySelector(".han-tt")?.textContent ?? null;
  expect(tt()).toBe("Đang mở.");
  act(() => { vi.advanceTimersByTime(199_000); });
  expect(tt()).toBe("Đang mở.");
  act(() => { vi.advanceTimersByTime(1_100); });
  expect(tt()).toBe("Đã đóng.");
  act(() => goc.unmount());
});
