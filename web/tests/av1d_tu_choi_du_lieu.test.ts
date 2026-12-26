import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { goiCoNhatKy } from "../src/lib/bao_mat/goi_co_nhat_ky";
import { Rest } from "../src/lib/db/rest";

const UID = "00000000-0000-0000-0000-000000000001";
const cfg = { url: "https://x.test/neondb" };
const tra = (body: string, status = 200) => (async () => new Response(body, { status })) as typeof fetch;
const TOKEN = `a.${Buffer.from(JSON.stringify({ sub: UID })).toString("base64url")}.b`;
const rest = (goi: typeof fetch) => new Rest(cfg, TOKEN, goiCoNhatKy(goi));
const nghe = () => vi.spyOn(console, "log").mockImplementation(() => {});
const dong = (g: ReturnType<typeof nghe>) => g.mock.calls.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);
afterEach(() => vi.restoreAllMocks());

describe("AV1: lời gọi dữ liệu bị từ chối được ghi (ASVS 16.3.2, 16.3.3)", () => {
  it("hàm SQL trả khong_du_quyen: ghi ai, ở đâu, không ghi tham số; kết quả giữ nguyên", async () => {
    const g = nghe();
    const body = JSON.stringify({ ok: false, data: null, errors: [{ code: "khong_du_quyen", params: {} }] });
    const r = await rest(tra(body)).rpc("kiem_chuoi_audit", { p_org: "bi-mat" });
    expect(r).toEqual(JSON.parse(body));
    expect(dong(g)).toEqual([expect.objectContaining({
      su_kien: "phan_quyen", ket_qua: "tu_choi", ly_do: "khong_du_quyen", uid: UID, duong: "/neondb/rest/v1/rpc/kiem_chuoi_audit",
    })]);
    expect(String(g.mock.calls[0][0])).not.toContain("bi-mat");
  });

  it("hàm SQL từ chối vì nghiệp vụ hay giới hạn: ghi mã lý do", async () => {
    const g = nghe();
    await rest(tra(JSON.stringify({ ok: false, data: null, errors: [{ code: "qua_nhieu_lan", params: {} }] }))).rpc("lay_hat_giong", {});
    expect(dong(g)).toEqual([expect.objectContaining({ su_kien: "tu_choi_du_lieu", ly_do: "qua_nhieu_lan" })]);
  });

  it("403 của Data API và sửa/xoá không trúng dòng nào: ghi từ chối quyền, bỏ chuỗi truy vấn", async () => {
    const g = nghe();
    await rest(tra('{"code":"42501","message":"ai@b.vn"}', 403)).select("term", "id=eq.bi-mat");
    await rest(tra("[]")).patch("term", "id=eq.bi-mat", { name: "x" });
    await rest(tra("[]")).delete("term", "id=eq.bi-mat");
    expect(dong(g).map((o) => [o.su_kien, o.duong])).toEqual(Array(3).fill(["phan_quyen", "/neondb/rest/v1/term"]));
    expect(g.mock.calls.join()).not.toMatch(/bi-mat|ai@b/);
  });

  it("lời gọi thành công và kết quả đọc rỗng không ghi gì", async () => {
    const g = nghe();
    await rest(tra('{"ok":true,"data":{"ok":false},"errors":[]}')).rpc("x", {});
    await rest(tra("[]")).select("term");
    await rest(tra('[{"id":1}]')).patch("term", "id=eq.1", {});
    await rest(tra("false")).rpc("is_platform_admin", {});
    expect(g).not.toHaveBeenCalled();
  });

  it("chạy thử và trạng thái chưa có gì để xem không tính; lần từ chối dài vẫn ghi", async () => {
    const g = nghe();
    const tuChoi = (code: string, data: unknown = null) => tra(JSON.stringify({ ok: false, data, errors: [{ code, params: {} }] }));
    await rest(tuChoi("thieu_dieu_kien")).rpc("kiem_tra_chuyen", {});
    for (const ma of ["chua_cong_bo", "chua_chon_lan_xep", "chua_gan_lop"]) await rest(tuChoi(ma)).rpc("x", {});
    expect(g).not.toHaveBeenCalled();
    await rest(tuChoi("danh_sach_co_loi", { loi_dong: "x".repeat(10_000) })).rpc("y", {});
    expect(dong(g)).toEqual([expect.objectContaining({ ly_do: "danh_sach_co_loi" })]);
  });

  it("mọi chỗ tạo Rest trong ứng dụng đều ghi lần từ chối", () => {
    const tep = (d: string): string[] => readdirSync(d, { withFileTypes: true })
      .flatMap((e) => (e.isDirectory() ? tep(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));
    const thieu = tep("src").flatMap((p) => readFileSync(p, "utf8").split("\n")
      .filter((l) => /new Rest\(/.test(l) && !l.includes("goiCoNhatKy(")).map(() => p));
    expect(thieu).toEqual([]);
  });
});
