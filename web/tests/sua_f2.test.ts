import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import type { Kq, Rest } from "../src/lib/db/rest";
import { luuTenMien } from "../src/lib/thanh_vien/du_lieu";
import { LOAI_BIET } from "../src/lib/thong_bao/du_lieu";

// F2/B9 (mã mời đã nhớ): từ AV1 dùng nút trên trang Tham gia, kiểm ở tests/av1b3_ma_moi.test.ts.
const doc = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf-8");
const ok = <T,>(data: T): Kq<T> => ({ ok: true, data, errors: [] });
const loi = (code: string): Kq<never> => ({ ok: false, data: null, errors: [{ code, params: {} }] });

describe("F2/S4: tên miền email chỉ platform admin đổi", () => {
  function rest(laPa: boolean, patch: Kq<unknown[]> = ok([])) {
    const goi: string[] = [];
    const r = {
      rpc: async (ham: string) => { goi.push(ham); return ok(laPa); },
      patch: async (bang: string, q: string, tt: object) => { goi.push(`patch:${bang}:${q}:${JSON.stringify(tt)}`); return patch; },
    } as unknown as Rest;
    return { r, goi };
  }
  it("admin trường: bị từ chối, không ghi gì", async () => {
    const { r, goi } = rest(false);
    const kq = await luuTenMien(r, "o", "truong.edu.vn");
    expect(kq.errors[0].code).toBe("ten_mien_chi_pa");
    expect(goi).toEqual(["is_platform_admin"]);
  });
  it("PA: ghi được, tên miền rỗng = tắt", async () => {
    const { r, goi } = rest(true);
    expect((await luuTenMien(r, "o", null)).ok).toBe(true);
    expect(goi[1]).toBe('patch:organization:id=eq.o:{"email_domain":null}');
  });
  it("trùng tên miền / tên miền sai được đổi sang mã riêng", async () => {
    expect((await luuTenMien(rest(true, loi("da_ton_tai")).r, "o", "a.edu.vn")).errors[0].code).toBe("ten_mien_da_co");
    expect((await luuTenMien(rest(true, loi("du_lieu_sai")).r, "o", "gmail.com")).errors[0].code).toBe("ten_mien_sai");
  });
});

describe("F2: câu chữ và loại thông báo mới", () => {
  const MA = ["qua_nhieu_lan_thu", "ma_ph_khong_hop_le", "email_chua_xac_minh", "ten_mien_chi_pa", "ten_mien_da_co", "thu_lai_sau"];
  it.each([["vi", vi], ["en", en]] as const)("%s có đủ mã lỗi mới", (_n, m) => {
    const l = (m as unknown as { hocKy: { loi: Record<string, string> } }).hocKy.loi;
    for (const k of MA) expect(l[k], k).toBeTruthy();
  });
  it.each([["vi", vi], ["en", en]] as const)("%s có câu chữ cho thông báo gỡ liên kết, nhãn xác minh và ghi chú tên miền", (_n, m) => {
    const x = m as unknown as {
      thongBao: { loai: Record<string, string> }; dangKyTruong: { pa: Record<string, string> }; thanhVien: Record<string, string>;
    };
    expect(x.thongBao.loai.phu_huynh_bo_lien_ket).toBeTruthy();
    expect(x.dangKyTruong.pa.emailDaXacMinh).toBeTruthy();
    expect(x.dangKyTruong.pa.emailChuaXacMinh).toBeTruthy();
    expect(x.thanhVien.tmChiPa).toBeTruthy();
  });
  it("loại thông báo được biết", () => {
    expect(LOAI_BIET).toContain("phu_huynh_bo_lien_ket");
  });
  it("trang quản trị nền tảng cho PA thấy email người nộp và nhãn xác minh", () => {
    const s = doc("src/components/truong/DonDangKyPa.tsx");
    expect(s).toContain("email_xac_minh");
    expect(s).toContain("pa.emailChuaXacMinh");
  });
});
