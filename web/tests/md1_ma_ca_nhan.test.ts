import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { BANG_CHU, DO_DAI, bamBang, bamMa, chuanHoa, dinhDang, goiY, kiemMa, kyTuKiemTra, taoMa } from "../src/lib/ma_ca_nhan/ma";

const PEPPER = "p".repeat(32);

describe("MD1 mã đăng nhập cá nhân", () => {
  it("mã mới: 16 ký tự trong bảng chữ, qua kiểm, hiển thị 4 nhóm", () => {
    const m = taoMa();
    expect(m).toHaveLength(DO_DAI);
    expect([...m].every((c) => BANG_CHU.includes(c))).toBe(true);
    expect(kiemMa(m)).toEqual({ ok: true, ma: m });
    expect(dinhDang(m)).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
  });

  it("200 000 mã không trùng nhau", () => {
    const thay = new Set<string>();
    for (let i = 0; i < 200_000; i++) thay.add(taoMa());
    expect(thay.size).toBe(200_000);
  });

  it("bắt mọi lỗi gõ sai đúng một ký tự", () => {
    for (let k = 0; k < 200; k++) {
      const m = taoMa();
      for (let i = 0; i < DO_DAI; i++) {
        for (const c of BANG_CHU) {
          if (c === m[i]) continue;
          const sai = m.slice(0, i) + c + m.slice(i + 1);
          expect(kiemMa(sai).ok).toBe(false);
        }
      }
    }
  });

  it("bắt gần hết lỗi đổi chỗ hai ký tự kề nhau", () => {
    let lot = 0;
    let tong = 0;
    for (let k = 0; k < 2000; k++) {
      const m = taoMa();
      for (let i = 0; i < DO_DAI - 1; i++) {
        if (m[i] === m[i + 1]) continue;
        tong++;
        if (kiemMa(m.slice(0, i) + m[i + 1] + m[i] + m.slice(i + 2)).ok) lot++;
      }
    }
    expect(lot / tong).toBeLessThan(0.01);
  });

  it("chuẩn hoá chịu lỗi người dùng: chữ thường, gạch, cách, O/I/L, dán cả đường dẫn", () => {
    const m = taoMa();
    const d = dinhDang(m).toLowerCase().replace(/-/g, " - ");
    expect(kiemMa(d)).toEqual({ ok: true, ma: m });
    expect(kiemMa("https://clubmatch.vn/vao#ma=" + dinhDang(m))).toEqual({ ok: true, ma: m });
    expect(chuanHoa("o-i-l")).toBe("011");
  });

  it("lý do lỗi rõ ràng", () => {
    const m = taoMa();
    expect(kiemMa("")).toEqual({ ok: false, ly_do: "rong" });
    expect(kiemMa(m.slice(0, 10))).toEqual({ ok: false, ly_do: "thieu" });
    expect(kiemMa(m + "0")).toEqual({ ok: false, ly_do: "thua" });
    expect(kiemMa("ABCD@EFG")).toEqual({ ok: false, ly_do: "ky_tu_la" });
  });

  it("nguồn ngẫu nhiên cố định cho kết quả cố định; ký tự kiểm tra khớp", () => {
    const m = taoMa(() => new Uint8Array(10));
    expect(m).toBe("0".repeat(15) + kyTuKiemTra("0".repeat(15)));
    expect(kiemMa(m).ok).toBe(true);
  });

  it("băm: cố định theo pepper, khác pepper thì khác, không chứa mã; so thời gian hằng", () => {
    const m = taoMa();
    const h = bamMa(dinhDang(m), PEPPER);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(bamMa(m.toLowerCase(), PEPPER)).toBe(h);
    expect(bamMa(m, "q".repeat(32))).not.toBe(h);
    expect(h).not.toContain(m.toLowerCase());
    expect(bamBang(h, h)).toBe(true);
    expect(bamBang(h, bamMa(taoMa(), PEPPER))).toBe(false);
    expect(bamBang(h, "")).toBe(false);
    expect(() => bamMa(m, "ngan")).toThrow("pepper_qua_ngan");
  });

  it("gợi ý chỉ lộ 4 ký tự cuối", () => {
    const m = taoMa();
    expect(goiY(m)).toBe("…" + m.slice(-4));
  });
});
