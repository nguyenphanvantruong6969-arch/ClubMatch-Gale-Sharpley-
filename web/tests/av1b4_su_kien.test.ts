// @vitest-environment jsdom
// AV1: cờ "vừa vào bằng mã" được nhận ở cả tên mới lẫn tên cũ, rồi bị xoá.
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

const ghi = vi.fn();
vi.mock("@/lib/phan_tich/su_kien", () => ({ ghiSuKien: (...a: unknown[]) => ghi(...a) }));
const { default: SuKienVao } = await import("@/components/vao/SuKienVao");
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("SuKienVao", () => {
  it.each(["__Host-cm_su_kien_vao", "cm_su_kien_vao"])("cờ %s: ghi một sự kiện và xoá đúng tên đó", (ten) => {
    vi.useFakeTimers();
    ghi.mockClear();
    const da: string[] = [];
    Object.defineProperty(document, "cookie", { configurable: true, get: () => `a=1; ${ten}=1`, set: (v: string) => da.push(v) });
    const goc = createRoot(document.body.appendChild(document.createElement("div")));
    act(() => goc.render(createElement(SuKienVao)));
    act(() => { vi.advanceTimersByTime(1600); });
    expect(ghi).toHaveBeenCalledWith("vao_ma_thanh_cong");
    expect(da).toEqual([`${ten}=; Max-Age=0; Path=/; SameSite=Lax; Secure`]);
    act(() => goc.unmount());
    vi.useRealTimers();
  });
});
