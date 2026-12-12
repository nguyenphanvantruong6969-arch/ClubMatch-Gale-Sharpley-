import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { batDauHoiDinhKy, CHU_KY_TIEN_DO_MS } from "../src/lib/hoc_ky/hoi_dinh_ky";

class Gia extends EventTarget {
  visibilityState = "visible";
  navigator = { onLine: true };
  phat(t: string) { this.dispatchEvent(new Event(t)); }
}

describe("batDauHoiDinhKy (C5: hỏi định kỳ thay Realtime)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("chu kỳ 15 giây; làm mới mỗi chu kỳ khi tab hiện và có mạng", () => {
    expect(CHU_KY_TIEN_DO_MS).toBe(15_000);
    const g = new Gia();
    const lam = vi.fn();
    batDauHoiDinhKy(lam, 1000, g, g);
    expect(lam).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(lam).toHaveBeenCalledTimes(3);
  });
  it("tab ẩn thì dừng hẳn; hiện lại thì làm mới ngay rồi tiếp tục", () => {
    const g = new Gia();
    const lam = vi.fn();
    batDauHoiDinhKy(lam, 1000, g, g);
    g.visibilityState = "hidden"; g.phat("visibilitychange");
    vi.advanceTimersByTime(10_000);
    expect(lam).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    g.visibilityState = "visible"; g.phat("visibilitychange");
    expect(lam).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2000);
    expect(lam).toHaveBeenCalledTimes(3);
  });
  it("mất mạng thì không hỏi; có mạng lại thì làm mới ngay", () => {
    const g = new Gia();
    const lam = vi.fn();
    batDauHoiDinhKy(lam, 1000, g, g);
    g.navigator.onLine = false; g.phat("offline");
    vi.advanceTimersByTime(5000);
    expect(lam).not.toHaveBeenCalled();
    g.navigator.onLine = true; g.phat("online");
    expect(lam).toHaveBeenCalledTimes(1);
  });
  it("mở trang khi tab đang ẩn thì chưa hẹn giờ; dọn dẹp thì gỡ hẹn giờ và trình nghe", () => {
    const g = new Gia();
    g.visibilityState = "hidden";
    const lam = vi.fn();
    const dung = batDauHoiDinhKy(lam, 1000, g, g);
    expect(vi.getTimerCount()).toBe(0);
    g.visibilityState = "visible"; g.phat("visibilitychange");
    expect(vi.getTimerCount()).toBe(1);
    dung();
    expect(vi.getTimerCount()).toBe(0);
    g.phat("visibilitychange"); g.phat("online");
    vi.advanceTimersByTime(5000);
    expect(lam).toHaveBeenCalledTimes(1);
  });
});
