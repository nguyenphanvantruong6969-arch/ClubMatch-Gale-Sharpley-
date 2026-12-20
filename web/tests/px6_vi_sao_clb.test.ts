import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { duongDi } from "../src/lib/phan_bo/duong_di";
import type { DongKetQua } from "../src/lib/phan_bo/cua_toi";

const l = (o: Partial<DongKetQua["lines"][number]>) => ({
  club_id: "c", rank: 1, outcome: "REJECTED", reason: "", waitlist_pos: null, cau: "", cut_score: null, diem_em: null, n_hoa: null, k_cho: null, ...o,
});
const dong = (lines: DongKetQua["lines"], club_id: string | null, rank: number | null, lottery_no: number | null = 7): DongKetQua => ({
  day_id: "d", club_id, rank, lottery_no, reason: "", lines,
});

describe("PX6 duongDi (chỉ dùng dữ liệu trang kết quả đã đọc)", () => {
  it("đường đi: nguyện vọng 1 đủ chỗ vì điểm, nguyện vọng 2 bốc thăm, nguyện vọng 3 vào, nguyện vọng 4 không cần xét", () => {
    const x = dong(
      [
        l({ club_id: "d", rank: 4, outcome: "REJECTED", reason: "SCORE" }),
        l({ club_id: "c", rank: 3, outcome: "ACCEPTED" }),
        l({ club_id: "b", rank: 2, reason: "LOTTERY", n_hoa: 5, k_cho: 2 }),
        l({ club_id: "a", rank: 1, reason: "SCORE", cut_score: 8, diem_em: 6.5 }),
      ],
      "c",
      3,
    );
    const r = duongDi(x);
    expect(r.buoc.map((b) => [b.rank, b.club, b.kieu])).toEqual([
      [1, "a", "diem"],
      [2, "b", "bocTham"],
      [3, "c", "vao"],
      [4, "d", "khongXet"],
    ]);
    expect(r.buoc[0]).toMatchObject({ chuan: 8, diem: 6.5 });
    expect(r.buoc[1]).toMatchObject({ n: 5, k: 2, soBocTham: 7 });
    expect(r.soBocTham).toBe(7);
    expect(r.vao).toBe("c");
  });
  it("CLB Tự do (FALLBACK, không hạng) đứng cuối và là nơi vào", () => {
    const r = duongDi(dong([l({ club_id: "t", rank: null, outcome: "FALLBACK", reason: "HET_NGUYEN_VONG" }), l({ club_id: "a", rank: 1, reason: "SCORE" })], "t", null));
    expect(r.buoc.map((b) => b.kieu)).toEqual(["diem", "tuDo"]);
  });
  it("mã lý do lạ không đoán: kiểu khac", () => {
    expect(duongDi(dong([l({ reason: "MA_MOI" })], null, null)).buoc[0].kieu).toBe("khac");
  });
  it("không có dòng lý do: đường đi rỗng, không lỗi", () => {
    expect(duongDi(dong([], null, null))).toMatchObject({ buoc: [], vao: null });
  });
  it("không dùng dữ liệu của em khác: hàm chỉ nhận một DongKetQua (không có tham số khác)", () => {
    expect(duongDi.length).toBe(1);
  });
});

describe("PX6 thẻ", () => {
  const src = (p: string) => readFileSync(join(__dirname, "..", p), "utf-8");
  it("trang kết quả dùng thẻ; không đọc bảng mới", () => {
    expect(src("src/app/[locale]/s/[org]/ket-qua/page.tsx")).toContain("ViSaoClb");
    expect(src("src/components/ket_qua/ViSaoClb.tsx")).not.toMatch(/rest\.|select\(/);
  });
  it("nhóm px6 đủ ở vi và en, cùng khoá", () => {
    const k = (o: unknown): string[] => (typeof o === "string" ? [""] : Object.entries(o as object).flatMap(([a, v]) => k(v).map((s) => (s ? `${a}.${s}` : a))));
    const a = k((vi as Record<string, unknown>).px6).sort();
    expect(a.length).toBeGreaterThan(8);
    expect(a).toEqual(k((en as Record<string, unknown>).px6).sort());
  });
});

describe("PX6 thẻ: khoá dự phòng khi thiếu số", () => {
  it("có khoá vaoKhongHang và chuaDatKhongSo ở cả vi và en", () => {
    for (const m of [vi, en] as Array<{ px6: { buoc: Record<string, string> } }>) {
      expect(m.px6.buoc.vaoKhongHang).toBeTruthy();
      expect(m.px6.buoc.chuaDatKhongSo).toBeTruthy();
    }
  });
});
