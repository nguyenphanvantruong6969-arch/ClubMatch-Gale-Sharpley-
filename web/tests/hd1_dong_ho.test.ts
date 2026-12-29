// @vitest-environment jsdom
// HD1, NH3: thời gian còn lại đổi đúng lúc sang phút mới, theo giờ máy chủ.
import { NextIntlClientProvider } from "next-intl";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import tin from "../messages/vi.json";
import DemNguoc from "../src/components/dang_ky/DemNguoc";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("máy lệch giờ vẫn theo giờ máy chủ; đổi đúng lúc sang phút mới; hết hạn thì ẩn", () => {
  const may = Date.parse("2026-12-10T00:00:00Z");
  vi.setSystemTime(may + 3 * 3_600_000); // đồng hồ trên máy chạy nhanh ba giờ
  const nut = document.createElement("div");
  const goc = createRoot(nut);
  act(() => goc.render(h(NextIntlClientProvider, { locale: "vi", messages: tin as never, timeZone: "UTC", children: h(DemNguoc, { han: "2026-12-10T00:03:20Z", bayDau: may, children: null }) })));
  const con = () => nut.querySelector(".dem-con")?.textContent ?? null;
  expect(con()).toBe("Còn 4 phút.");
  act(() => { vi.advanceTimersByTime(19_000); });
  expect(con()).toBe("Còn 4 phút.");
  act(() => { vi.advanceTimersByTime(1_100); });
  expect(con()).toBe("Còn 3 phút.");
  act(() => { vi.advanceTimersByTime(180_100); });
  expect(nut.querySelector(".dem-nguoc")).toBeNull();
  act(() => goc.unmount());
});
