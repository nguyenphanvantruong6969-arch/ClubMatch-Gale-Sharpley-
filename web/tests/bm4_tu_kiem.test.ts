import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chuoiCamKet, hrefTuKiem, MA_HTTP_TU_KIEM, tenTepTuKiem } from "../src/lib/phan_bo/tu_kiem";

const doc = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("BM4 tự kiểm kết quả", () => {
  it("chuỗi cam kết khớp công thức SQL: seed ‖ term_id ‖ muối, SHA-256 hex", () => {
    const term = "00000000-0000-4000-8000-00000000ABCD";
    const muoi = "ab".repeat(32);
    expect(chuoiCamKet(7, term, muoi)).toBe(`7${term.toLowerCase()}${muoi}`);
    const bam = createHash("sha256").update(chuoiCamKet(7, term, muoi), "utf8").digest("hex");
    expect(bam).toMatch(/^[0-9a-f]{64}$/);
    // cùng công thức với migration (app.bam_cam_ket) và scripts/tu_kiem_ket_qua.py
    expect(doc("neon/migrations/20261220170000_bm4_cam_ket_hat_giong.sql")).toContain("p_seed::text || p_term::text || p_muoi");
    expect(readFileSync(new URL("../../scripts/tu_kiem_ket_qua.py", import.meta.url), "utf8")).toContain('"%s%s%s" % (seed, term, muoi)');
  });

  it("đường dẫn công khai theo ngôn ngữ, tên tệp và mã HTTP", () => {
    expect(hrefTuKiem("vi", "x")).toBe("/tu-kiem/x");
    expect(hrefTuKiem("en", "x")).toBe("/en/self-check/x");
    expect(tenTepTuKiem("t")).toBe("tu-kiem-t.json");
    expect(MA_HTTP_TU_KIEM.khong_dang_nhap).toBe(401);
  });

  it("gói tự kiểm ghi cùng câu lệnh với lần xếp, và route tải dùng token của người gọi", () => {
    const chay = doc("src/lib/phan_bo/chay.ts");
    expect(chay).toMatch(/with k as \(select public\.ghi_lan_xep\([\s\S]*public\.ghi_goi_tu_kiem/);
    const route = doc("src/app/api/tu-kiem/[term]/route.ts");
    expect(route).toContain("layToken");
    expect(route).not.toContain("sqlDichVu");
  });

  it("trang công khai chỉ đọc phần công khai, không tải gói bằng quyền dịch vụ", () => {
    const trang = doc("src/app/[locale]/self-check/[term]/page.tsx");
    expect(trang).toContain("docTuKiem");
    expect(trang).not.toContain("tai_goi_tu_kiem");
    expect(doc("src/lib/phan_bo/tu_kiem_doc.ts")).toContain("public.tu_kiem_ket_qua");
  });
});
