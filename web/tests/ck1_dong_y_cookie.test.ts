import { describe, expect, it } from "vitest";
import {
  HAN_GIAY, PHIEN_BAN_DONG_Y, TEN_COOKIE_DONG_Y, canHoi, docDongY, duocDoLuong, ghiDongY, maHoaDongY, xoaDongY,
} from "@/lib/dong_y_cookie/dong_y";

const BAY_GIO = 1_800_000_000_000;
const ck = (v: string) => `a=1; ${TEN_COOKIE_DONG_Y}=${v}; b=2`;

describe("CK1: quy tắc đồng ý cookie, hàng loạt tình huống", () => {
  it("khứ hồi: đồng ý và từ chối đều đọc lại đúng", () => {
    for (const phanTich of [true, false]) {
      const d = { phanTich, luc: BAY_GIO };
      expect(docDongY(ck(maHoaDongY(d)), BAY_GIO)).toEqual(d);
    }
  });

  // Mỗi dòng: mô tả tình huống, giá trị cookie (undefined = không có), kết quả mong đợi (null = phải hỏi lại).
  const t = Math.floor(BAY_GIO / 1000);
  const tinhHuong: Array<[string, string | undefined, boolean | null]> = [
    ["lần đầu vào, chưa có cookie", undefined, null],
    ["cookie rỗng", "", null],
    ["cookie bị sửa tay: chữ lạ", "yes", null],
    ["cookie bị sửa tay: đồng ý nhưng sai khuôn", `v1.pt1`, null],
    ["cookie bị sửa tay: pt=2", `v1.pt2.t${t}`, null],
    ["cookie bị sửa tay: số âm", `v1.pt1.t-5`, null],
    ["phiên bản cũ (0): hỏi lại", `v0.pt1.t${t}`, null],
    ["phiên bản mới hơn (2): hỏi lại", `v2.pt1.t${t}`, null],
    ["đã từ chối hôm nay", `v1.pt0.t${t}`, false],
    ["đã đồng ý hôm nay", `v1.pt1.t${t}`, true],
    ["đồng ý cách đây 179 ngày", `v1.pt1.t${t - 179 * 86400}`, true],
    ["đồng ý cách đây 181 ngày: hết hạn", `v1.pt1.t${t - 181 * 86400}`, null],
    ["từ chối cách đây 400 ngày: cũng hỏi lại", `v1.pt0.t${t - 400 * 86400}`, null],
    ["đồng hồ lệch: thời điểm ở tương lai xa", `v1.pt1.t${t + 40 * 86400}`, null],
    ["chèn thêm đuôi: v1.pt1.t1;x", `v1.pt1.t${t}x`, null],
    ["số quá dài", `v1.pt1.t${"9".repeat(20)}`, null],
  ];
  it.each(tinhHuong)("%s", (_ten, gia_tri, mongDoi) => {
    const kq = docDongY(gia_tri === undefined ? "a=1" : ck(gia_tri), BAY_GIO);
    if (mongDoi === null) expect(kq).toBeNull();
    else expect(kq?.phanTich).toBe(mongDoi);
  });

  it("không nhầm với cookie có tên chứa tên của ta", () => {
    expect(docDongY(`x_${TEN_COOKIE_DONG_Y}=v1.pt1.t${t}`, BAY_GIO)).toBeNull();
    expect(docDongY(`${TEN_COOKIE_DONG_Y}x=v1.pt1.t${t}`, BAY_GIO)).toBeNull();
  });

  it("hai cookie trùng tên: lấy cái đầu, vẫn hợp lệ hoặc hỏi lại, không bao giờ ném lỗi", () => {
    expect(() => docDongY(`${TEN_COOKIE_DONG_Y}=zzz; ${TEN_COOKIE_DONG_Y}=v1.pt1.t${t}`, BAY_GIO)).not.toThrow();
  });

  it("đo lường chỉ chạy khi có đồng ý còn hạn VÀ không có tín hiệu không theo dõi", () => {
    const dongY = { phanTich: true, luc: BAY_GIO };
    const tuChoi = { phanTich: false, luc: BAY_GIO };
    expect(duocDoLuong(null, {})).toBe(false); // im lặng không phải đồng ý
    expect(duocDoLuong(tuChoi, {})).toBe(false);
    expect(duocDoLuong(dongY, {})).toBe(true);
    expect(duocDoLuong(dongY, undefined)).toBe(true);
    expect(duocDoLuong(dongY, { globalPrivacyControl: true })).toBe(false);
    expect(duocDoLuong(dongY, { doNotTrack: "1" })).toBe(false);
    expect(duocDoLuong(dongY, { doNotTrack: "yes" })).toBe(false);
    expect(duocDoLuong(dongY, { doNotTrack: "0" })).toBe(true);
  });

  it("chỉ hỏi khi chưa có lựa chọn hợp lệ", () => {
    expect(canHoi(null)).toBe(true);
    expect(canHoi({ phanTich: false, luc: BAY_GIO })).toBe(false);
  });

  it("chuỗi ghi cookie: hạn 180 ngày, cùng site, Secure chỉ trên HTTPS, không HttpOnly (trình duyệt cần đọc)", () => {
    const d = { phanTich: false, luc: BAY_GIO };
    const https = ghiDongY(d, true);
    expect(https).toContain(`Max-Age=${HAN_GIAY}`);
    expect(https).toContain("SameSite=Lax");
    expect(https).toContain("Secure");
    expect(https).not.toContain("HttpOnly");
    expect(ghiDongY(d, false)).not.toContain("Secure");
    for (const s of xoaDongY(true)) expect(s).toContain("Max-Age=0");
    expect(xoaDongY(true).map((s) => s.split("=")[0])).toEqual([`__Host-${TEN_COOKIE_DONG_Y}`, TEN_COOKIE_DONG_Y]);
    expect(xoaDongY(false)).toHaveLength(1);
    expect(maHoaDongY(d)).toBe(`v${PHIEN_BAN_DONG_Y}.pt0.t${t}`);
  });
});
