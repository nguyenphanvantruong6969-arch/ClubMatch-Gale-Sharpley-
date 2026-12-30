import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import TurnstileWidget from "../../src/components/TurnstileWidget";
import {
  TURNSTILE_SCRIPT,
  datLaiTurnstile,
  goTurnstile,
  veTurnstile,
  type TurnstileApi,
} from "../../src/lib/auth/turnstile_widget";

const api = () =>
  ({
    render: vi.fn(() => "w1"),
    reset: vi.fn(),
    remove: vi.fn(),
  }) satisfies TurnstileApi;
const el = {} as HTMLElement;

describe("C2-FIX1: Turnstile vẽ bằng tay", () => {
  it("tải api.js ở chế độ render=explicit (không dựa vào lần quét trang duy nhất)", () => {
    expect(TURNSTILE_SCRIPT).toBe("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
  });

  it("vẽ khi api đã sẵn (tới trang bằng điều hướng phía khách), với khoá và giao diện sáng", () => {
    const a = api();
    expect(veTurnstile(a, el, "k", null)).toBe("w1");
    expect(a.render).toHaveBeenCalledWith(el, { sitekey: "k", size: "flexible", theme: "light" });
  });

  it("BT11: vẽ theo ngôn ngữ và nền của trang", () => {
    const a = api();
    veTurnstile(a, el, "k", null, { theme: "dark", language: "vi" });
    expect(a.render).toHaveBeenCalledWith(el, { sitekey: "k", size: "flexible", theme: "dark", language: "vi" });
  });

  it("không vẽ hai lần; chưa có api hoặc chưa có phần tử thì chờ", () => {
    const a = api();
    expect(veTurnstile(a, el, "k", "w0")).toBe("w0");
    expect(veTurnstile(undefined, el, "k", null)).toBeNull();
    expect(veTurnstile(a, null, "k", null)).toBeNull();
    expect(a.render).not.toHaveBeenCalled();
  });

  it("render ném lỗi thì trả null, không làm vỡ trang", () => {
    const a = { ...api(), render: vi.fn(() => { throw new Error("bad key"); }) };
    expect(veTurnstile(a, el, "k", null)).toBeNull();
  });

  it("gỡ và đặt lại đúng hộp theo id; bỏ qua khi không có hộp hoặc api ném lỗi", () => {
    const a = api();
    goTurnstile(a, "w1");
    datLaiTurnstile(a, "w1");
    expect(a.remove).toHaveBeenCalledWith("w1");
    expect(a.reset).toHaveBeenCalledWith("w1");
    goTurnstile(a, null);
    datLaiTurnstile(undefined, "w1");
    expect(a.remove).toHaveBeenCalledTimes(1);
    const hong = { ...api(), remove: vi.fn(() => { throw new Error("gone"); }), reset: vi.fn(() => { throw new Error("gone"); }) };
    expect(() => goTurnstile(hong, "w1")).not.toThrow();
    expect(() => datLaiTurnstile(hong, "w1")).not.toThrow();
  });

  it("HTML máy chủ không còn class cf-turnstile (tránh api.js tự vẽ thêm một hộp)", () => {
    const h = renderToStaticMarkup(createElement(TurnstileWidget, { siteKey: "k" }));
    expect(h).toContain("turnstile-box");
    expect(h).not.toContain("cf-turnstile");
    expect(h).not.toContain("data-sitekey");
  });
});
