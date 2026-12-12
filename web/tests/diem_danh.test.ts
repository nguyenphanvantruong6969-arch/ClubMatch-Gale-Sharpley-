import { describe, expect, it } from "vitest";
import { canTraCho, docForm, macDinh, tomTatCuaEm } from "@/lib/phan_bo/diem_danh";
import { docFlash } from "@/lib/portal/dieu_huong";
import { LOAI_BIET } from "@/lib/thong_bao/du_lieu";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("D6 điểm danh", () => {
  it("đọc form: chỉ ô tt_<uuid> với trạng thái hợp lệ", () => {
    expect(docForm([["locale", "vi"], [`tt_${A}`, "vang"], [`tt_${B}`, "co_mat"]])).toEqual([
      { membership_id: A, trang_thai: "vang" }, { membership_id: B, trang_thai: "co_mat" },
    ]);
    expect(docForm([[`tt_${A}`, "tre"]])).toBeNull();
    expect(docForm([["tt_x", "vang"]])).toBeNull();
    expect(docForm([[`tt_${A}`, "vang"], [`tt_${A}`, "co_mat"]])).toBeNull();
    expect(docForm([["locale", "vi"]])).toBeNull();
  });

  it("mặc định có mặt, buổi đã ghi thì lấy lại", () => {
    const d = { buoi_gan_day: [{ id: "s", ngay: "2026-12-10", diem: { [A]: "vang" as const } }] };
    expect(macDinh(d, "2026-12-10", A)).toBe("vang");
    expect(macDinh(d, "2026-12-10", B)).toBe("co_mat");
    expect(macDinh(d, "2026-12-17", A)).toBe("co_mat");
  });

  it("ngưỡng trả chỗ là 2", () => {
    expect([0, 1, 2, 3].map(canTraCho)).toEqual([false, false, true, true]);
  });

  it("tóm tắt cho học sinh chỉ tính 3 buổi gần nhất", () => {
    const r = tomTatCuaEm([
      { club_id: "c", ngay: "2026-11-01", trang_thai: "vang" },
      { club_id: "c", ngay: "2026-11-08", trang_thai: "vang" },
      { club_id: "c", ngay: "2026-11-15", trang_thai: "co_mat" },
      { club_id: "c", ngay: "2026-11-22", trang_thai: "vang_phep" },
      { club_id: "c", ngay: "2026-11-29", trang_thai: "vang" },
    ]);
    expect(r).toEqual([{ club_id: "c", co_mat: 1, vang: 3, vang_phep: 1, vang_gan_day: 1 }]);
  });

  it("flash và thông báo mới", () => {
    for (const ok of ["daLuuDiemDanh", "daTraChoDoVang"]) expect(docFlash({ ok })).toEqual({ ok, params: {} });
    expect(LOAI_BIET).toEqual(expect.arrayContaining(["vang_canh_bao", "tra_cho_vang"]));
  });
});
