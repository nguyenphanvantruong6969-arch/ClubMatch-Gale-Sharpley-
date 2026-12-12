import { describe, expect, it } from "vitest";
import {
  CO_CAU_MAC_DINH, demNhom, docJson, kiemTraCau, kiemTraCoCau, kiemTraNganHang, mulberry32, rutBoXemThu, thanSoanCau, xuatJson,
  type CauHoi, type DoKho,
} from "../src/lib/thu_thach/ngan_hang";

const mcq = (stem: string, difficulty: DoKho = "medium", extra: Partial<CauHoi> = {}): CauHoi => ({
  kind: "mcq", stem, options: ["a", "b", "c"], difficulty, bankGroup: null, points: 1, sort: 0, key: { choice: 1 }, ...extra,
});
const so = (stem: string, difficulty: DoKho = "medium", extra: Partial<CauHoi> = {}): CauHoi => ({
  kind: "numeric", stem, difficulty, bankGroup: null, points: 1, sort: 0, key: { value: 42, tolerance: 0.5 }, ...extra,
});
const bank = (de: number, vua: number, kho: number): CauHoi[] => [
  ...Array.from({ length: de }, (_, i) => mcq(`de ${i}`, "easy")),
  ...Array.from({ length: vua }, (_, i) => (i % 2 ? so(`vua ${i}`) : mcq(`vua ${i}`))),
  ...Array.from({ length: kho }, (_, i) => mcq(`kho ${i}`, "hard")),
];

describe("kiemTraCoCau", () => {
  it.each([
    [{ easy: 4, medium: 4, hard: 2 }, true], [{ easy: 1 }, true], [{}, false], [{ easy: 0, medium: 0, hard: 0 }, false], [{ easy: -1, medium: 3 }, false],
    [{ easy: 1.5 }, false], [{ easy: "2" }, false], [{ extreme: 3 }, false], [null, false], [[1, 2], false], ["x", false], [{ easy: 101 }, false],
  ])("%j hợp lệ = %s", (m, ok) => expect(kiemTraCoCau(m).length === 0).toBe(ok));
});

describe("kiemTraCau", () => {
  it("câu hợp lệ không có lỗi", () => {
    expect(kiemTraCau(mcq("Câu?"))).toEqual([]);
    expect(kiemTraCau(so("Tính?"))).toEqual([]);
    expect(kiemTraCau({ kind: "upload", stem: "Quay video", difficulty: "easy", bankGroup: null, points: 1, sort: 0, key: null })).toEqual([]);
  });
  it.each<[string, Partial<CauHoi>, string]>([
    ["nội dung trống", { stem: "   " }, "cau_thieu_noi_dung"],
    ["nội dung quá dài", { stem: "x".repeat(1001) }, "cau_thieu_noi_dung"],
    ["một lựa chọn", { options: ["a"] }, "cau_so_dap_an_sai"],
    ["bảy lựa chọn", { options: ["a", "b", "c", "d", "e", "f", "g"] }, "cau_so_dap_an_sai"],
    ["lựa chọn trống", { options: ["a", " "] }, "cau_so_dap_an_sai"],
    ["lựa chọn trùng", { options: ["a", "A"] }, "cau_dap_an_trung"],
    ["không có đáp án đúng", { key: null }, "cau_thieu_dap_an_dung"],
    ["đáp án đúng ngoài phạm vi", { key: { choice: 3 } }, "cau_thieu_dap_an_dung"],
    ["đáp án đúng âm", { key: { choice: -1 } }, "cau_thieu_dap_an_dung"],
    ["đáp án đúng không nguyên", { key: { choice: 0.5 } }, "cau_thieu_dap_an_dung"],
    ["độ khó lạ", { difficulty: "impossible" as DoKho }, "cau_do_kho_sai"],
    ["nhóm sai dạng", { bankGroup: "a b" }, "cau_nhom_sai"],
    ["điểm 0", { points: 0 }, "cau_diem_sai"],
    ["điểm 11", { points: 11 }, "cau_diem_sai"],
  ])("trắc nghiệm: %s", (_ten, doi, ma) => expect(kiemTraCau({ ...mcq("Câu?"), ...doi })[0]?.code).toBe(ma));
  it.each<[string, CauHoi["key"], string]>([
    ["thiếu đáp số", null, "cau_dap_an_so_sai"],
    ["đáp số NaN", { value: Number.NaN, tolerance: 0 }, "cau_dap_an_so_sai"],
    ["đáp số vô cực", { value: Infinity, tolerance: 0 }, "cau_dap_an_so_sai"],
    ["sai số âm", { value: 1, tolerance: -0.1 }, "cau_sai_so_sai"],
    ["sai số NaN", { value: 1, tolerance: Number.NaN }, "cau_sai_so_sai"],
  ])("điền số: %s", (_ten, key, ma) => expect(kiemTraCau({ ...so("Tính?"), key })[0]?.code).toBe(ma));
  it("loại lạ bị từ chối", () => expect(kiemTraCau({ ...mcq("x"), kind: "essay" as never }).map((l) => l.code)).toContain("cau_loai_sai"));
});

describe("kiemTraNganHang", () => {
  it("đủ cơ cấu 4/4/2 thì không có lỗi và đếm đúng", () => {
    const tt = kiemTraNganHang("QUIZ", bank(5, 4, 3), CO_CAU_MAC_DINH);
    expect(tt.loi).toEqual([]);
    expect(tt.moiDoKho).toEqual({ easy: { can: 4, co: 5 }, medium: { can: 4, co: 4 }, hard: { can: 2, co: 3 } });
  });
  it("thiếu câu ở một độ khó: ngan_hang_thieu kèm do_kho, can, co", () => {
    const tt = kiemTraNganHang("QUIZ", bank(5, 4, 1), CO_CAU_MAC_DINH);
    expect(tt.loi).toEqual([{ code: "ngan_hang_thieu", params: { do_kho: "hard", can: 2, co: 1 } }]);
  });
  it("câu cùng nhóm chỉ tính một ý (như phép rút của SQL)", () => {
    const b = [...bank(4, 4, 0), mcq("k1", "hard", { bankGroup: "G" }), mcq("k2", "hard", { bankGroup: "G" })];
    expect(demNhom(b, "hard")).toBe(1);
    expect(kiemTraNganHang("QUIZ", b, CO_CAU_MAC_DINH).loi[0]).toEqual({ code: "ngan_hang_thieu", params: { do_kho: "hard", can: 2, co: 1 } });
  });
  it("lỗi của một câu kèm vị trí của câu đó", () => {
    const b = bank(4, 4, 2);
    b[3] = { ...b[3], key: null };
    expect(kiemTraNganHang("QUIZ", b, CO_CAU_MAC_DINH).loi).toContainEqual({ code: "cau_thieu_dap_an_dung", params: { vi_tri: 4 } });
  });
  it("cơ cấu sai bị báo", () => expect(kiemTraNganHang("QUIZ", bank(4, 4, 2), { easy: 0, medium: 0, hard: 0 }).loi[0].code).toBe("co_cau_sai"));
  it("QUIZ không nhận câu upload và ngược lại; MEDIA cần ít nhất một câu upload", () => {
    const up: CauHoi = { kind: "upload", stem: "Quay", difficulty: "easy", bankGroup: null, points: 1, sort: 0, key: null };
    expect(kiemTraNganHang("QUIZ", [...bank(4, 4, 2), up], CO_CAU_MAC_DINH).loi.map((l) => l.code)).toContain("cau_khong_hop_loai");
    expect(kiemTraNganHang("MEDIA", [up], CO_CAU_MAC_DINH).loi).toEqual([]);
    expect(kiemTraNganHang("MEDIA", [], CO_CAU_MAC_DINH).loi).toEqual([{ code: "ngan_hang_thieu", params: { do_kho: "upload", can: 1, co: 0 } }]);
    expect(kiemTraNganHang("MEDIA", [mcq("x")], CO_CAU_MAC_DINH).loi.map((l) => l.code)).toContain("cau_khong_hop_loai");
  });
  it("quá 300 câu bị báo", () => expect(kiemTraNganHang("QUIZ", bank(301, 0, 0), { easy: 1, medium: 0, hard: 0 }).loi.map((l) => l.code)).toContain("ngan_hang_qua_lon"));
});

describe("rutBoXemThu", () => {
  const b: CauHoi[] = [...bank(6, 6, 3), mcq("kho-nhom-a", "hard", { bankGroup: "A" }), mcq("kho-nhom-a2", "hard", { bankGroup: "A" })];
  const dem = (bo: ReturnType<typeof rutBoXemThu>["bo"], tien: string) => bo.filter((c) => c.stem.startsWith(tien)).length;
  it("50 lần rút: đúng cơ cấu 4/4/2, mỗi nhóm tối đa một câu, mỗi câu một lần", () => {
    const thay = new Set<string>();
    for (let s = 1; s <= 50; s++) {
      const { bo, loi } = rutBoXemThu("QUIZ", b, CO_CAU_MAC_DINH, mulberry32(s));
      expect(loi).toEqual([]);
      expect(bo.length).toBe(10);
      expect(dem(bo, "de ")).toBe(4);
      expect(dem(bo, "vua ")).toBe(4);
      expect(dem(bo, "kho")).toBe(2);
      expect(bo.filter((c) => c.stem.startsWith("kho-nhom-a")).length).toBeLessThanOrEqual(1);
      expect(new Set(bo.map((c) => c.stem)).size).toBe(10);
      thay.add(bo.map((c) => c.stem).join("|"));
    }
    expect(thay.size).toBeGreaterThan(20);
  });
  it("cùng hạt giống cho cùng bộ; hạt khác cho bộ khác", () => {
    const a = rutBoXemThu("QUIZ", b, CO_CAU_MAC_DINH, mulberry32(7)).bo;
    expect(rutBoXemThu("QUIZ", b, CO_CAU_MAC_DINH, mulberry32(7)).bo).toEqual(a);
    expect(rutBoXemThu("QUIZ", b, CO_CAU_MAC_DINH, mulberry32(8)).bo).not.toEqual(a);
  });
  it("đáp án được xáo nhưng đủ và giữ chỉ số gốc; kết quả không có đáp án đúng", () => {
    const vi = new Set<string>();
    for (let s = 1; s <= 30; s++) {
      const { bo } = rutBoXemThu("QUIZ", [mcq("x", "easy")], { easy: 1, medium: 0, hard: 0 }, mulberry32(s));
      const o = bo[0].options;
      expect([...o].map((x) => x.id).sort()).toEqual([0, 1, 2]);
      for (const x of o) expect(x.text).toBe(["a", "b", "c"][x.id]);
      vi.add(o.map((x) => x.id).join(""));
      expect(JSON.stringify(bo)).not.toMatch(/key|choice|tolerance|answer/i);
    }
    expect(vi.size).toBeGreaterThan(1);
  });
  it("ngân hàng thiếu thì không rút, trả lỗi", () => {
    const r = rutBoXemThu("QUIZ", bank(1, 1, 1), CO_CAU_MAC_DINH, mulberry32(1));
    expect(r.bo).toEqual([]);
    expect(r.loi.length).toBeGreaterThan(0);
  });
  it("MEDIA: trả các câu upload theo thứ tự `sort`", () => {
    const up = (s: string, sort: number): CauHoi => ({ kind: "upload", stem: s, difficulty: "easy", bankGroup: null, points: 1, sort, key: null });
    const { bo } = rutBoXemThu("MEDIA", [up("b", 2), up("a", 1)], CO_CAU_MAC_DINH, mulberry32(1));
    expect(bo.map((c) => c.stem)).toEqual(["a", "b"]);
  });
});

describe("nhập và xuất JSON", () => {
  const b = [...bank(2, 2, 1), so("Tính", "hard", { bankGroup: "g.1", points: 3 })];
  it("xuất rồi nhập lại cho đúng nội dung (không kèm id)", () => {
    const co = b.map((c, i) => ({ ...c, id: `id-${i}` }));
    const txt = xuatJson("QUIZ", co);
    expect(txt).not.toContain("id-0");
    const r = docJson(txt, "QUIZ");
    expect(r.ok).toBe(true);
    const boSort = (c: CauHoi) => ({ ...c, sort: 0 });
    expect(r.cau.map(boSort)).toEqual(b.map(boSort));
  });
  it("loại khác bị từ chối; tệp rỗng, hỏng, quá lớn, quá nhiều câu bị từ chối", () => {
    const txt = xuatJson("QUIZ", b);
    expect(docJson(txt, "MEDIA").loi[0].code).toBe("tep_sai_loai");
    expect(docJson("không phải json", "QUIZ").loi[0].code).toBe("tep_khong_hop_le");
    expect(docJson("", "QUIZ").loi[0].code).toBe("tep_khong_hop_le");
    expect(docJson("x".repeat(400_001), "QUIZ").loi[0].code).toBe("tep_qua_lon");
    expect(docJson(JSON.stringify({ dinhDang: "khac", phienBan: 1, loai: "QUIZ", cauHoi: [] }), "QUIZ").ok).toBe(false);
    expect(docJson(JSON.stringify({ dinhDang: "clubmatch-ngan-hang-cau-hoi", phienBan: 1, loai: "QUIZ", cauHoi: [] }), "QUIZ").ok).toBe(false);
    const nhieu = JSON.parse(txt) as { cauHoi: CauHoi[] };
    nhieu.cauHoi = Array.from({ length: 301 }, (_, i) => mcq(`c${i}`));
    expect(docJson(JSON.stringify(nhieu), "QUIZ").loi[0].code).toBe("ngan_hang_qua_lon");
  });
  it("MỘT câu sai là không nhập câu nào, lỗi kèm vị trí", () => {
    const t = JSON.parse(xuatJson("QUIZ", b)) as { cauHoi: Record<string, unknown>[] };
    t.cauHoi[2].key = { choice: 99 };
    const r = docJson(JSON.stringify(t), "QUIZ");
    expect(r.ok).toBe(false);
    expect(r.cau).toEqual([]);
    expect(r.loi).toEqual([{ code: "cau_thieu_dap_an_dung", params: { vi_tri: 3 } }]);
  });
  it.each([
    ["mục không phải đối tượng", [1, "x", null]],
    ["loại lạ", [{ kind: "essay", stem: "x" }]],
    ["lựa chọn không phải chuỗi", [{ kind: "mcq", stem: "x", options: ["a", 1], key: { choice: 0 } }]],
    ["nội dung không phải chuỗi", [{ kind: "mcq", stem: 5, options: ["a", "b"], key: { choice: 0 } }]],
    ["nhóm không phải chuỗi", [{ kind: "mcq", stem: "x", options: ["a", "b"], key: { choice: 0 }, bankGroup: 7 }]],
    ["câu upload trong QUIZ", [{ kind: "upload", stem: "x" }]],
  ])("tệp hỏng: %s", (_ten, cauHoi) => {
    const r = docJson(JSON.stringify({ dinhDang: "clubmatch-ngan-hang-cau-hoi", phienBan: 1, loai: "QUIZ", cauHoi }), "QUIZ");
    expect(r.ok).toBe(false);
    expect(r.cau).toEqual([]);
    expect(r.loi.length).toBeGreaterThan(0);
  });
  it("khoá __proto__ trong tệp không làm bẩn Object", () => {
    const txt = '{"dinhDang":"clubmatch-ngan-hang-cau-hoi","phienBan":1,"loai":"QUIZ","__proto__":{"polluted":1},"cauHoi":[{"kind":"mcq","stem":"x","options":["a","b"],"key":{"choice":0},"__proto__":{"polluted":1}}]}';
    docJson(txt, "QUIZ");
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("thanSoanCau", () => {
  it("trắc nghiệm: nội dung và đáp án tách riêng, cắt khoảng trắng, không rò đáp án vào body", () => {
    const t = thanSoanCau({ ...mcq("  Câu?  "), options: [" a ", "b"], id: "q1" });
    expect(t.question).toEqual({ id: "q1", kind: "mcq", body: { stem: "Câu?", options: ["a", "b"] }, difficulty: "medium", bank_group: null, points: 1, sort: 0 });
    expect(t.key).toEqual({ choice: 1 });
    expect(JSON.stringify(t.question)).not.toMatch(/choice|key/);
  });
  it("điền số và upload", () => {
    expect(thanSoanCau(so("Tính")).key).toEqual({ value: 42, tolerance: 0.5 });
    expect(thanSoanCau({ kind: "upload", stem: "Quay", difficulty: "easy", bankGroup: null, points: 1, sort: 0, key: null }).key).toEqual({});
  });
});
