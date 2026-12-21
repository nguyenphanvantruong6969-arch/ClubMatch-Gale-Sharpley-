import { describe, expect, it } from "vitest";
import { docFlash, urlVoiFlash } from "@/lib/portal/dieu_huong";
import { chuanXuongDong, chuaXem, hopLe } from "@/lib/thong_bao_clb/du_lieu";
import { khoaNoiDung } from "@/lib/thong_bao/du_lieu";

describe("NF2 thông báo câu lạc bộ", () => {
  it("độ dài khớp CHECK trong SQL (sau khi bỏ khoảng trắng hai đầu)", () => {
    expect(hopLe("Họp", "Phòng 204")).toBe(true);
    expect(hopLe("   ", "Phòng 204")).toBe(false);
    expect(hopLe("x".repeat(121), "a")).toBe(false);
    expect(hopLe("a", "x".repeat(2001))).toBe(false);
    expect(hopLe("a", ` ${"x".repeat(2000)} `)).toBe(true);
    const crlf = `${"x".repeat(999)}\r\n${"y".repeat(1000)}`;
    expect(hopLe("a", crlf)).toBe(false);
    expect(hopLe("a", chuanXuongDong(crlf))).toBe(true);
  });

  it("chỉ đánh dấu thông báo chưa xem; loại thông báo mới có câu riêng; flash hợp lệ", () => {
    const x = (id: string, da_xem: boolean) => ({ id, club_id: "c", club_name: "C", tieu_de: "t", noi_dung: "n", created_at: "", da_xem });
    expect(chuaXem([x("1", true), x("2", false)])).toEqual(["2"]);
    expect(khoaNoiDung("thong_bao_clb")).toBe("thong_bao_clb");
    const sp = Object.fromEntries(new URL(urlVoiFlash("/t/x/thong-bao-clb/y", { ok: "daDangThongBao", params: { n: 3 } }), "https://e.vn").searchParams);
    expect(docFlash(sp)).toEqual({ ok: "daDangThongBao", params: { n: 3 } });
  });
});
