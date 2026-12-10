import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { moTaLoi } from "../src/lib/hoc_ky/loi";

const goc = (p: string) => new URL(`../${p}`, import.meta.url);
const doc = (p: string) => readFileSync(goc(p), "utf-8");

/** Mọi mã lỗi `{code}` mà TypeScript, SQL và Python của W3 có thể trả ra. */
function maLoiTrongMa(): Set<string> {
  const ma = new Set<string>();
  const them = (s: string, re: RegExp) => { for (const m of s.matchAll(re)) ma.add(m[1]); };
  for (const f of ["src/lib/hoc_ky/giai_doan.ts", "src/lib/hoc_ky/loai_clb.ts", "src/lib/supabase/rest.ts"]) {
    them(doc(f), /(?:\bl\(|\bloi\(|\bthat(?:<[^>]*>)?\()\s*"([a-z_0-9]+)"/g);
  }
  them(doc("src/lib/supabase/rest.ts"), /return "([a-z_0-9]+)";/g);
  for (const f of ["src/app/[locale]/a/[org]/hoc-ky/actions.ts", "src/app/[locale]/t/[org]/actions.ts", "src/app/api/hoc-ky/[term]/so-nhap/route.ts",
    "src/app/[locale]/s/[org]/actions.ts", "src/app/api/dang-ky/[term]/cho/route.ts"]) {
    them(doc(f), /\bsai\("([a-z_0-9]+)"/g);
    them(doc(f), /(?:\be\(|\bloi\(\d+, |code: )"([a-z_0-9]+)"/g);
    them(doc(f), /loi\(\d+,\s*"([a-z_0-9]+)"/g);
  }
  for (const f of ["src/lib/thu_thach/ngan_hang.ts", "src/lib/thu_thach/form.ts"]) {
    them(doc(f), /(?:\bloi|\bl)\("([a-z_0-9]+)"/g);
    them(doc(f), /code: "([a-z_0-9]+)"/g);
  }
  for (const f of ["src/app/[locale]/t/[org]/thu-thach/actions.ts", "src/app/[locale]/t/[org]/thu-thach/cham-actions.ts", "src/app/api/thu-thach/[club]/ngan-hang/route.ts",
    "src/lib/thu_thach/api_diem.ts"]) {
    them(doc(f), /(?:\be\(|\bloi\(\d+, |code: )"([a-z_0-9]+)"/g);
  }
  for (const f of readdirSync(goc("supabase/migrations")).filter((x) => x.includes("_w4_"))) {
    them(doc(`supabase/migrations/${f}`), /w4_loi\('([a-z_0-9]+)'/g);
    them(doc(`supabase/migrations/${f}`), /'code',\s*'([a-z_0-9]+)'/g);
    them(doc(`supabase/migrations/${f}`), /\be := '([a-z_0-9]+)'/g);        // mã lỗi từng dòng của nhap_diem_csv
  }
  for (const f of readdirSync(goc("supabase/migrations")).filter((x) => x.includes("_w3_"))) {
    const s = doc(`supabase/migrations/${f}`);
    them(s, /'code',\s*'([a-z_0-9]+)'/g);
    them(s, /then '([a-z_0-9]+)'/g);
  }
  them(doc("api/so_nhap/xuat.py"), /_loi\("([a-z_0-9]+)"/g);
  them(doc("api/so_nhap/xuat.py"), /return \d+, "([a-z_0-9]+)"/g);
  ma.delete("loi_chung"); // thêm lại bên dưới: luôn phải có
  ma.add("loi_chung");
  return ma;
}

type Loi = Record<string, string>;

describe("mọi mã lỗi đều có câu chữ ở cả hai ngôn ngữ", () => {
  const ma = maLoiTrongMa();
  it("quét được đủ mã (chống quét rỗng)", () => {
    for (const k of ["chua_co_ngay", "ngay_thieu_suc_chua", "tuyen_chon_thieu_thu_thach", "khong_du_quyen", "ten_hoc_ky_da_co", "diem_san_sai",
      "khong_dang_nhap", "chua_cau_hinh", "khong_xac_thuc_duoc", "dk_khong_xuat_duoc", "ma_khong_tim_thay",
      "ngay_chua_chon", "khong_phai_hoc_sinh", "chua_mo_dang_ky",
      "het_gio_cau", "qua_han_nop", "thieu_nguoi_cham", "csv_co_loi", "csv_khong_hop_le", "khong_liet_ke_clb", "trung_dong", "clb_khong_co_thu_thach", "ma_hoc_sinh_khong_ton_tai", "diem_khong_hop_le", "het_giai_doan_cham", "khong_phai_media", "chua_nop", "media_qua_lon", "media_qua_dai", "media_khong_hop_le", "ngan_hang_thieu", "cau_thieu_dap_an_dung", "tep_sai_loai", "co_cau_sai", "thu_thach_da_khoa"]) expect(ma.has(k), k).toBe(true);
    expect(ma.size).toBeGreaterThan(60);
  });
  it.each([["vi", vi], ["en", en]] as const)("%s", (_ten, m) => {
    const loi = (m as { hocKy: { loi: Loi } }).hocKy.loi;
    const thieu = [...ma].filter((k) => !loi[k]);
    expect(thieu).toEqual([]);
  });
  it("tham số {x} dùng trong câu chữ khớp tham số mà mã gửi (giai_doan.ts)", () => {
    const loi = (vi as { hocKy: { loi: Loi } }).hocKy.loi;
    expect(loi.ngay_thieu_suc_chua).toMatch(/\{ngay\}.*\{suc_chua\}.*\{can\}/);
    expect(loi.chuyen_khong_hop_le).toMatch(/\{tu\}.*\{den\}/);
    for (const k of ["cong_mo_chua_du_5_ngay", "demand_review_chua_du_48_gio", "khieu_nai_chua_du_3_ngay"]) expect(loi[k]).toContain("{gio}");
  });
  it("câu chữ nói rõ SQL đếm toàn bộ học sinh đang học (khớp kiem_tra_chuyen)", () => {
    expect((vi as { hocKy: { loi: Loi } }).hocKy.loi.ngay_thieu_suc_chua).toMatch(/tất cả \{can\} học sinh/);
    expect((en as { hocKy: { loi: Loi } }).hocKy.loi.ngay_thieu_suc_chua).toMatch(/all \{can\} active students/);
  });
});

describe("moTaLoi", () => {
  const t = (k: string, p?: Record<string, string | number>) => `[${k}${p ? JSON.stringify(p) : ""}]`;
  it("mã có câu chữ -> dùng câu đó với tham số", () => {
    expect(moTaLoi(t, { code: "chua_co_ngay", params: { a: 1 } }, () => true)).toBe('[loi.chua_co_ngay{"a":1}]');
  });
  it("mã lạ -> câu chung, không bao giờ ra mã trần", () => {
    expect(moTaLoi(t, { code: "ma_la", params: {} }, () => false)).toBe("[loi.loi_chung]");
  });
});
