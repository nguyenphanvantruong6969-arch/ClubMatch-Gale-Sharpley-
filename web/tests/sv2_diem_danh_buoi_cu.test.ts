/** SV2: buổi cũ hơn 6 buổi gần nhất vẫn hiện đúng dấu đã ghi, để bấm Lưu không ghi đè nhầm. Dữ liệu MÔ PHỎNG. */
import { describe, expect, it, vi } from "vitest";
import type { Rest } from "../src/lib/db/rest";
import { buoiCua, docDiemDanhClb, macDinh } from "../src/lib/phan_bo/diem_danh";

const CLB = "c";
const GAN = [6, 5, 4, 3, 2, 1].map((n) => ({ id: `s${n}`, ngay: `2026-12-1${n}`, diem: {} }));
const ok = <T>(data: T) => ({ ok: true as const, data, errors: [] });
const hong = { ok: false as const, data: null, errors: [{ code: "loi_chung", params: {} }] };

function gia(buoi: unknown = ok([{ id: "cu" }]), dau: unknown = ok([{ membership_id: "m", trang_thai: "vang" }]), gan = GAN) {
  const select = vi.fn(async (bang: string) => (bang === "attendance_session" ? buoi : dau));
  const rpc = vi.fn(async () => ok({ buoi_gan_day: gan }));
  return { rest: { rpc, select } as unknown as Rest, select };
}

describe("SV2: điểm danh buổi cũ", () => {
  it("ngày cũ hơn 6 buổi gần nhất: đọc thêm và hiện đúng dấu", async () => {
    const { rest, select } = gia();
    const r = await docDiemDanhClb(rest, CLB, "2026-11-20");
    expect(buoiCua(r.data!, "2026-11-20")?.id).toBe("cu");
    expect(macDinh(r.data!, "2026-11-20", "m")).toBe("vang");
    expect(select).toHaveBeenNthCalledWith(1, "attendance_session", "club_id=eq.c&ngay=eq.2026-11-20&select=id");
    expect(select).toHaveBeenNthCalledWith(2, "attendance_mark", "session_id=eq.cu&select=membership_id,trang_thai");
    expect(r.data!.buoi_gan_day).toHaveLength(6); // lịch sử 6 buổi giữ nguyên
  });
  it("không đọc thêm khi không thể thiếu buổi nào, hoặc ngày sai", async () => {
    for (const ngay of ["", "2026-12-14", "2026-12-20", "2026-11-31", "x&club_id=eq.y"]) {
      const { rest, select } = gia();
      await docDiemDanhClb(rest, CLB, ngay);
      expect(select).not.toHaveBeenCalled();
    }
    const it5 = gia(undefined, undefined, GAN.slice(0, 5));
    await docDiemDanhClb(it5.rest, CLB, "2026-11-20");
    expect(it5.select).not.toHaveBeenCalled();
  });
  it("ngày cũ chưa ghi: giữ nguyên, mặc định có mặt", async () => {
    const r = await docDiemDanhClb(gia(ok([])).rest, CLB, "2026-11-20");
    expect(buoiCua(r.data!, "2026-11-20")).toBeUndefined();
    expect(macDinh(r.data!, "2026-11-20", "m")).toBe("co_mat");
  });
  it("đọc không được thì báo lỗi, không dựng bảng «có mặt hết»", async () => {
    expect((await docDiemDanhClb(gia(hong).rest, CLB, "2026-11-20")).ok).toBe(false);
    expect((await docDiemDanhClb(gia(undefined, hong).rest, CLB, "2026-11-20")).ok).toBe(false);
  });
});
