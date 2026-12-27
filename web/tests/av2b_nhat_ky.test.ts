import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("../src/lib/auth/neon", () => ({ neonAuth: () => null }));
import { coGhiLoi, ghiDauVaoSai, TRAN_DAU_VAO } from "../src/lib/bao_mat/nhat_ky_bao_mat";
import { loiDauVao } from "../src/lib/bao_mat/loi_dau_vao";
import { ghiNeuHong } from "../src/lib/auth/neon-api";
import { lienKetGoogle } from "../src/lib/ma_ca_nhan/gan";

const nghe = () => vi.spyOn(console, "log").mockImplementation(() => {});
const dong = (g: ReturnType<typeof nghe>) => g.mock.calls.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

const tep = (d: string): string[] => readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? tep(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));

describe("AV2: dữ liệu bị ứng dụng loại được ghi (ASVS 16.3.3)", () => {
  it("ghi mã lỗi và đường, trả đúng lỗi như trước; lỗi cấu hình hay hết phiên thì không ghi", () => {
    const g = nghe();
    expect(loiDauVao("/t/[org]/diem-danh", "du_lieu_sai")).toEqual({ code: "du_lieu_sai", params: {} });
    expect(loiDauVao("/x", "ly_do_ngan", { min: 5 })).toEqual({ code: "ly_do_ngan", params: { min: 5 } });
    for (const c of ["chua_cau_hinh", "khong_dang_nhap", "loi_chung"]) loiDauVao("/x", c);
    expect(dong(g).map((o) => [o.su_kien, o.ket_qua, o.ly_do, o.duong])).toEqual([
      ["dau_vao_sai", "tu_choi", "du_lieu_sai", "/t/[org]/diem-danh"], ["dau_vao_sai", "tu_choi", "ly_do_ngan", "/x"],
    ]);
  });

  it("có trần mỗi giờ, dòng cuối là bo_bot, giờ sau ghi lại", () => {
    vi.useFakeTimers({ now: new Date("2031-01-01T00:00:00Z") });
    const g = nghe();
    for (let i = 0; i < TRAN_DAU_VAO + 50; i++) ghiDauVaoSai("/x", "du_lieu_sai");
    expect(dong(g)).toHaveLength(TRAN_DAU_VAO + 1);
    expect(dong(g).at(-1)).toMatchObject({ ly_do: "bo_bot" });
    vi.setSystemTime(new Date("2031-01-01T01:00:00Z"));
    ghiDauVaoSai("/x", "du_lieu_sai");
    expect(dong(g)).toHaveLength(TRAN_DAU_VAO + 2);
  });

  it("server action không tự dựng lỗi dữ liệu sai mà quên ghi", () => {
    const thieu = tep("src/app").filter((p) => /actions\.ts$/.test(p)).flatMap((p) => [...readFileSync(p, "utf8")
      .matchAll(/(?:loi: |errors: \[)\{ code: "(\w+)"/g)].map((m) => `${p}: ${m[1]}`))
      .filter((x) => !/: (chua_cau_hinh|khong_dang_nhap)$/.test(x));
    expect(thieu).toEqual([]);
  });
});

describe("AV2: đường vào bằng mã được ghi (ASVS 16.3.1)", () => {
  it("action chỉ đưa cho nhật ký vai và mã lý do, không đưa mã, email hay IP", () => {
    const s = readFileSync("src/app/[locale]/vao/actions.ts", "utf8");
    const goi = s.match(/ghiSuKien\("dang_nhap_ma_ca_nhan"[\s\S]*?\}\);/)?.[0] ?? "";
    expect(goi).toContain("lyDo: kq.errors[0]?.code");
    expect(goi).not.toMatch(/fd\.|\bip\b|email|bam|token/);
  });
});

describe("AV2: dịch vụ ngoài hỏng thì có dòng nhật ký (ASVS 16.3.4)", () => {
  it("lỗi mạng: ghi rồi ném tiếp; quá thời gian chờ có mã riêng", async () => {
    const g = nghe();
    await expect(coGhiLoi("/kho-tep", "kho_tep", async () => { throw new Error("ten hoc sinh"); })).rejects.toThrow();
    await expect(coGhiLoi("/kho-tep", "kho_tep", async () => { throw new DOMException("x", "TimeoutError"); })).rejects.toThrow();
    expect(dong(g).map((o) => [o.su_kien, o.ly_do, o.duong])).toEqual([["loi_kiem_soat", "kho_tep", "/kho-tep"], ["loi_kiem_soat", "kho_tep_cho", "/kho-tep"]]);
    expect(g.mock.calls.join()).not.toContain("hoc sinh");
  });

  it("dịch vụ đăng nhập: 5xx được ghi, người dùng nhập sai mã (4xx) thì không", async () => {
    const g = nghe();
    await ghiNeuHong(async () => ({ error: { status: 400, code: "INVALID_OTP" } }));
    await ghiNeuHong(async () => ({ error: null }));
    expect(g).not.toHaveBeenCalled();
    await ghiNeuHong(async () => ({ error: { status: 503 } }));
    expect(dong(g)).toEqual([expect.objectContaining({ su_kien: "loi_kiem_soat", ly_do: "dang_nhap_5xx", duong: "/dich-vu-dang-nhap" })]);
  });

  it("gắn Google mà không gọi được dịch vụ: ghi, trả lỗi như trước", async () => {
    const g = nghe();
    const r = await lienKetGoogle({ baseUrl: "https://a.test/auth", cookie: "bi-mat", origin: "https://b.test", callbackURL: "https://b.test/x",
      fetcher: (async () => { throw new Error("tls"); }) as typeof fetch });
    expect(r).toEqual({ loi: "loi_chung" });
    expect(dong(g)).toEqual([expect.objectContaining({ ly_do: "gan_google" })]);
    expect(g.mock.calls.join()).not.toContain("bi-mat");
  });

  it("kho tệp bọc mọi thao tác", () => {
    const s = readFileSync("src/lib/media/kho.ts", "utf8");
    for (const f of ["kyTaiLen", "xemTep", "dauTep", "ghiTep", "docTep"]) expect(s).toContain(`${f}: g(k.${f})`);
  });
});
