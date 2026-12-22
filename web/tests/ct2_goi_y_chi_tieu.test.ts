import { afterEach, describe, expect, it, vi } from "vitest";
import { Rest } from "@/lib/db/rest";
import { docNhuCau, tangCho } from "@/lib/hoc_ky/nhu_cau";
import { tinhGoiY } from "@/lib/phan_bo/chay_goi_y";
import { clbTheoBuoi, coDau, yeuCauTuUrl, type ClbGoiY } from "@/lib/phan_bo/goi_y_chi_tieu";
import { docFlash, urlVoiFlash } from "@/lib/portal/dieu_huong";

vi.mock("server-only", () => ({}));

const CLB = "6f1c2a7e-3b4d-4c5e-8f9a-0b1c2d3e4f5a";
const tra = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const rest = (goi: (url: string, init: RequestInit) => Response) => {
  const f = vi.fn(async (u: unknown, i?: RequestInit) => goi(String(u), i ?? {}));
  return { r: new Rest({ url: "https://x.test/neondb" }, "tok", f as never), f };
};

describe("CT2 gợi ý chỉ tiêu: yêu cầu từ URL", () => {
  it("mở trang không tự chạy động cơ; chỉ tính khi bấm", () => {
    expect(yeuCauTuUrl({})).toEqual({ loai: "chua" });
    expect(yeuCauTuUrl({ tinh: "1" })).toEqual({ loai: "de_xuat" });
  });
  it("thử một thay đổi; đầu vào sai không đi tới động cơ", () => {
    expect(yeuCauTuUrl({ tu: "CLB002", den: "CLB003", k: "4" })).toEqual({ loai: "thu", buoc: { tu: "CLB002", den: "CLB003", k: 4 } });
    for (const sai of [{ tu: "CLB002", den: "CLB002", k: "1" }, { tu: "CLB002", den: "CLB003", k: "0" }, { tu: "x", den: "CLB003", k: "1" }, { tu: "CLB002" },
      { tu: ["CLB002", "CLB003"], den: "CLB003", k: "1" }]) {
      expect(yeuCauTuUrl(sai)).toEqual({ loai: "sai" });
    }
  });
  it("số có dấu; bỏ CLB tự do, nhóm theo buổi", () => {
    expect([coDau(3), coDau(-2), coDau(0)]).toEqual(["+3", "−2", "0"]);
    const c = (ma: string, buoi: string, tu_do = false) => ({ ma, buoi, tu_do }) as ClbGoiY;
    expect(clbTheoBuoi([c("A", "T2", true), c("B", "T2"), c("C", "T4"), c("D", "T2")]).map((x) => [x.buoi, x.clb.map((y) => y.ma)])).toEqual([["T2", ["B", "D"]], ["T4", ["C"]]]);
  });
});

describe("CT2 gọi động cơ", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("gửi gói ẩn danh và hạt giống của lần đã công bố, kèm thay đổi đang thử", async () => {
    const { r } = rest(() => tra({ ok: true, errors: [], data: { hat_giong: 42, du_lieu: { dinhDang: 1 }, ket_qua: [["HS00001"]] } }));
    const py = vi.fn(async (...a: [URL, RequestInit]) => tra({ ok: true, errors: [], data: { buoc: a.slice(2) } }));
    vi.stubGlobal("fetch", py);
    const kq = await tinhGoiY({ rest: r, token: "tok" }, CLB, "https://web.test", { tu: "CLB002", den: "CLB003", k: 1 });
    expect(kq.ok).toBe(true);
    expect(String(py.mock.calls[0][0])).toBe("https://web.test/api/phan_bo/goi_y_chi_tieu");
    expect(JSON.parse(String(py.mock.calls[0][1].body))).toEqual({
      term_id: CLB, seed: 42, du_lieu: { dinhDang: 1 }, ket_qua: [["HS00001"]], buoc: [{ tu: "CLB002", den: "CLB003", k: 1 }],
    });
  });
  it("chưa công bố thì không gọi động cơ", async () => {
    const { r } = rest(() => tra({ ok: false, data: null, errors: [{ code: "chua_cong_bo", params: {} }] }));
    const py = vi.fn();
    vi.stubGlobal("fetch", py);
    expect((await tinhGoiY({ rest: r, token: "tok" }, CLB, "https://web.test", null)).errors[0].code).toBe("chua_cong_bo");
    expect(py).not.toHaveBeenCalled();
  });
});

describe("CT2 tăng chỗ ở giai đoạn Xem nhu cầu", () => {
  it("chỉ ghi khi số mới lớn hơn, và điều kiện nằm trong câu ghi", async () => {
    const { r, f } = rest((_u, i) => tra(i.method === "PATCH" ? [{ id: CLB }] : [{ name: "Robot", capacity: 20 }]));
    expect(await tangCho(r, CLB, "25")).toEqual({ ok: true, data: { clb: "Robot", so: 25 }, errors: [] });
    expect(f.mock.calls[1][0]).toBe(`https://x.test/neondb/rest/v1/club?id=eq.${CLB}&capacity=lt.25`);
    expect(f.mock.calls[1][1]?.body).toBe(JSON.stringify({ capacity: 25 }));
  });
  it("bằng hoặc nhỏ hơn, CLB tự do, đầu vào sai: không ghi", async () => {
    const { r, f } = rest(() => tra([{ name: "Robot", capacity: 20 }]));
    expect((await tangCho(r, CLB, "20")).errors[0]).toEqual({ code: "cho_chi_tang", params: { cho: 20 } });
    for (const sai of ["", "-1", "2.5", "0", "1001", "abc"]) expect((await tangCho(r, CLB, sai)).errors[0].code).toBe("thieu_so_cho");
    const td = rest(() => tra([{ name: "Đọc sách", capacity: null }]));
    expect((await tangCho(td.r, CLB, "30")).errors[0].code).toBe("khong_tim_thay");
    expect([...f.mock.calls, ...td.f.mock.calls].every((c) => c[1]?.method === "GET")).toBe(true);
  });
  it("máy chủ chưa có hàm đếm thì trả bảng rỗng, không làm hỏng trang", async () => {
    expect((await docNhuCau(rest(() => tra({ code: "PGRST202" }, 404)).r, CLB)).size).toBe(0);
    expect((await docNhuCau(rest(() => tra({ ok: true, errors: [], data: [{ club_id: CLB, nv1: 3, chon: 9 }] })).r, CLB)).get(CLB)).toEqual({ club_id: CLB, nv1: 3, chon: 9 });
  });
  it("thông báo sau khi lưu đọc lại được từ URL", () => {
    const u = new URL(urlVoiFlash("/t/x", { ok: "daTangCho", params: { clb: "Robot", so: 25 } }), "https://e.vn");
    expect(docFlash(Object.fromEntries(u.searchParams))).toEqual({ ok: "daTangCho", params: { clb: "Robot", so: 25 } });
  });
});
