import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { daQuaHan, hanRaO, hanTuForm } from "../src/lib/hoc_ky/han_dong";
import { duongQuayLai } from "../src/lib/portal/quay_lai";
import { vaiKhac } from "../src/lib/portal/vai";
import { buocThuatSi } from "../src/lib/trang_chu_admin/viec_tiep";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const bay = new Date("2026-12-30T00:00:00Z");

describe("LG1: hạn đóng đăng ký", () => {
  it("giờ Việt Nam vào và ra khớp nhau; để trống là bỏ hạn", () => {
    expect(hanTuForm("2027-01-10T17:00", null, bay)).toEqual({ iso: "2027-01-10T10:00:00.000Z" });
    expect(hanRaO("2027-01-10T10:00:00+00:00")).toBe("2027-01-10T17:00");
    expect(hanTuForm("", null, bay)).toBeNull();
    expect(hanRaO(null)).toBe("");
  });
  it("sớm hơn 120 giờ kể từ lúc mở (hay từ bây giờ) thì từ chối; đã qua cũng từ chối", () => {
    expect(hanTuForm("2027-01-02T07:00", null, bay)).toEqual({ loi: "han_dong_qua_gan" });
    expect(hanTuForm("2027-01-02T07:00", "2026-12-20T00:00:00Z", bay)).toEqual({ iso: "2027-01-02T00:00:00.000Z" });
    expect(hanTuForm("2026-12-29T07:00", "2026-12-01T00:00:00Z", bay)).toEqual({ loi: "han_dong_qua_gan" });
    expect(hanTuForm("mai", null, bay)).toEqual({ loi: "du_lieu_sai" });
  });
  it("đã qua hạn", () => {
    expect(daQuaHan("2026-12-29T00:00:00Z", bay.getTime())).toBe(true);
    expect(daQuaHan(null, bay.getTime())).toBe(false);
  });
});

describe("LG3: chuyển vai", () => {
  const m = (role: string, slug: string, status = "active") => ({ role, slug, status });
  it("liệt kê các cổng khác, bỏ cổng đang đứng và vai chưa hoạt động", () => {
    const ds = [m("school_admin", "a"), m("club_staff", "a"), m("homeroom", "a"), m("parent", "a"), m("student", "b", "pending")];
    expect(vaiKhac(ds, "/a/a").map((x) => x.duong)).toEqual(["/t/a", "/parent"]);
    expect(vaiKhac([m("student", "a")], "/s/a")).toEqual([]);
  });
  it("hai trường cùng vai thì kèm tên trường", () => {
    expect(vaiKhac([m("club_staff", "a"), m("club_staff", "b"), m("parent", "a")], "/parent").every((x) => x.kemTruong)).toBe(true);
  });
});

describe("LG5: quay lại đúng trang", () => {
  it("chỉ nhận đường của cổng trong site", () => {
    for (const ok of ["/s/thpt-mau", "/en/t/thpt-mau/diem-danh", "/a/thpt-mau/hoc-ky"]) expect(duongQuayLai(ok)).toBe(ok);
    for (const sai of ["//evil.example", "https://evil.example", "/s/../x", "/s/a/..", "/sign-in", "/s/thpt?x=1", null, ["/s/thpt"]]) expect(duongQuayLai(sai)).toBeNull();
  });
});

describe("LG2, LG4, LG7, LG9, LG10", () => {
  it("cổng đang mở vẫn có lối tới phụ huynh, sự kiện, hồ sơ; quá hạn thì không còn biểu mẫu", () => {
    const t = doc("src/app/[locale]/s/[org]/page.tsx");
    expect(t.slice(t.indexOf("<DangKyForm"))).toContain("<LienKetHocSinh");
    expect(t).toContain("|| quaHan");
    expect(doc("src/components/cong_cu_clb/LienKetHocSinh.tsx")).toContain('"phu-huynh"');
  });
  it("đã đổi chỗ thì lý do được ghi là của lúc công bố", () => {
    expect(doc("src/app/[locale]/s/[org]/ket-qua/page.tsx")).toContain('daDoi ? t.giu("viSaoLucCongBo")');
  });
  it("năm bước có bước chuẩn bị học kỳ, xong từ PRECHECK", () => {
    const tt = (phase: "SETUP" | "PRECHECK") => buocThuatSi({ coDanhSach: true, coMa: false, phase })[1].trangThai;
    expect([tt("SETUP"), tt("PRECHECK")]).toEqual(["dang", "xong"]);
  });
  it("ô mã cá nhân chỉ ra trang đúng cho mã mời và mã phụ huynh", () => {
    const f = doc("src/components/vao/VaoForm.tsx");
    expect(f).toContain("tho.length === 10");
    expect(f).toContain("tho.length === 8");
  });
  it("trang chọn câu lạc bộ không hiện số người đang chọn", () => {
    expect(doc("src/components/dang_ky/DangKyForm.tsx")).not.toContain('"cho.dem"');
  });
});
