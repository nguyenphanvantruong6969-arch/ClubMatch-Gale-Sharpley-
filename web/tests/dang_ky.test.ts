import { readFileSync as docTep } from "node:fs";
import { join as noi } from "node:path";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { CHU_KY_DEM_CHO_GIAY } from "../src/lib/hoc_ky/phieu_dang_ky";

const goc = new URL("../", import.meta.url).pathname;
const doc = (p: string) => readFileSync(join(goc, p), "utf-8");
function tep(dir: string): string[] {
  return readdirSync(join(goc, dir)).flatMap((n) => {
    const r = `${dir}/${n}`;
    return statSync(join(goc, r)).isDirectory() ? tep(r) : [r];
  });
}

describe("gói của học sinh KHÔNG có Realtime (KIEN_TRUC §1.6)", () => {
  const cua = [...tep("src/components/dang_ky"), "src/app/[locale]/s/[org]/page.tsx", "src/app/[locale]/s/[org]/actions.ts", "src/lib/hoc_ky/phieu_dang_ky.ts", "src/lib/dang_ky/du_lieu.ts"];
  it.each(cua)("%s không nghe kênh, không import client trình duyệt Supabase hay TienDoLive", (f) => {
    const s = doc(f);
    expect(s).not.toMatch(/\.channel\(|postgres_changes|WebSocket|EventSource|supabase\/browser|TienDoLive|@supabase\//);
  });
  it("chỉ trang tiến độ của admin tự làm mới (C5: hỏi định kỳ, không còn Realtime)", () => {
    const live = doc("src/components/hoc_ky/TienDoLive.tsx");
    expect(live).toMatch(/batDauHoiDinhKy/);
    expect(live).not.toMatch(/\.channel\(|postgres_changes|WebSocket|EventSource|@supabase\//);
    const dung = tep("src").filter((f) => /\.tsx?$/.test(f) && doc(f).includes("TienDoLive") && !f.endsWith("TienDoLive.tsx"));
    expect(dung).toEqual(["src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page.tsx"]);
  });
});

describe("bộ đếm chỗ", () => {
  it("tra mỗi 15 giây, không nhanh hơn; dùng hằng số, không số cứng", () => {
    expect(CHU_KY_DEM_CHO_GIAY).toBeGreaterThanOrEqual(15);
    const s = doc("src/components/dang_ky/DangKyForm.tsx");
    // UI11: hẹn lần sau bằng khoangHoiTiep (rải đều / lùi dần), không bao giờ ngắn hơn chu kỳ (tests/hoi_cho.test.ts).
    expect(s).toMatch(/setTimeout\(.*khoangHoiTiep\(CHU_KY_DEM_CHO_GIAY \* 1000/);
    expect(s).not.toMatch(/setInterval\(/);
    expect(s).toMatch(/visibilityState/);
  });
  it("route chỉ trả số đếm và cho phép dùng lại 10 giây", () => {
    const s = doc("src/app/api/dang-ky/[term]/cho/route.ts");
    expect(s).toMatch(/private, max-age=10/);
    expect(doc("src/lib/dang_ky/du_lieu.ts")).toMatch(/select=club_id,chosen,capacity/);
  });
});

describe("hạn đóng cổng không dùng màu đỏ; thanh chỗ có chữ 'Đông'", () => {
  it("giao diện đăng ký không dùng màu danger cho hạn; chữ Đông có trong cả hai ngôn ngữ", () => {
    expect(doc("src/components/dang_ky/DangKyForm.tsx")).not.toMatch(/notice-err[^\n]*han|danger[^\n]*han/);
    expect((vi as { dangKy: { cho: { dong: string } } }).dangKy.cho.dong).toBe("Đông");
    expect((en as { dangKy: { cho: { dong: string } } }).dangKy.cho.dong.length).toBeGreaterThan(0);
  });
});

describe("câu chữ dangKy / tienDo đủ ở vi và en", () => {
  const phang = (o: unknown, p = ""): string[] =>
    typeof o === "object" && o !== null ? Object.entries(o).flatMap(([k, v]) => phang(v, p ? `${p}.${k}` : k)) : [p];
  it("cùng bộ khoá", () => {
    for (const ns of ["dangKy"] as const) expect(phang((vi as never)[ns]).sort()).toEqual(phang((en as never)[ns]).sort());
    expect(phang((vi as { hocKy: { tienDo: unknown } }).hocKy.tienDo).sort()).toEqual(phang((en as { hocKy: { tienDo: unknown } }).hocKy.tienDo).sort());
  });
  it("mọi khoá dangKy.* mà mã dùng đều có", () => {
    const s = doc("src/components/dang_ky/DangKyForm.tsx") + doc("src/app/[locale]/s/[org]/page.tsx");
    const dung = [...s.matchAll(/\bt[d]?\("([a-zA-Z.]+)"/g)].map((m) => m[1]);
    const co = new Set(phang((vi as { dangKy: unknown }).dangKy));
    const thieu = dung.filter((k) => !co.has(k) && !k.startsWith("loi.") && !k.startsWith("khongTimThay") && !k.startsWith("loai.") && !k.startsWith("chung."));
    expect(thieu.filter((k) => !["title", "lede"].includes(k) || !co.has(k))).toEqual([]);
  });
});

describe("DT5: nộp xong thì «Việc cần làm» phía trên phải đổi theo", () => {
  it("DangKyForm làm mới trang sau khi nộp thành công", () => {
    const ma = docTep(noi(__dirname, "../src/components/dang_ky/DangKyForm.tsx"), "utf-8");
    expect(ma).toMatch(/if \(kq\.ok\) \{ setTrangThai\("submitted"\);.*router\.refresh\(\)/);
  });
});
