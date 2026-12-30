/** BN2: trang điểm danh một câu lạc bộ gọn lại: một việc nổi bật, việc ít dùng gấp thành hàng. Dữ liệu MÔ PHỎNG. */
import { createElement } from "react";
import { prerender } from "react-dom/static";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import { bocLoiVan } from "./ve_co_loi_van";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";

vi.mock("next-intl/server", () => ({
  getMessages: async () => ({}),
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: (locale === "en" ? en : viMsg) as never, namespace: namespace as never }),
}));
vi.mock("@/app/[locale]/cong-cu-clb/actions", () => new Proxy({}, { get: (_, k) => (k === "then" ? undefined : "/x"), has: () => true }));
vi.mock("@/app/[locale]/t/[org]/diem-danh/actions", () => ({ luuDiemDanhAction: "/x", traChoDoVangAction: "/x" }));

import CongCuBuoi from "../src/components/cong_cu_clb/CongCuBuoi";
import DiemDanhClbView from "../src/components/diem_danh/DiemDanhClbView";
import type { NhatKy } from "../src/lib/phan_bo/cong_cu_clb";
import type { DiemDanhClb } from "../src/lib/phan_bo/diem_danh";

const NAY = "2026-12-25"; // thứ Sáu
const TOI = "2027-01-01";
const d = (them: Partial<DiemDanhClb> = {}): DiemDanhClb => ({
  term: { id: "t", name: "HK1", phase: "MONITORING" }, clb: { id: "c", name: "Guitar", day_id: "d", buoi: "Thứ Sáu" }, hom_nay: NAY,
  hoc_sinh: [{ membership_id: "m", ten: "Nguyễn An", ma: "HS1", lop: "10A1", vang_gan_day: 0 }],
  buoi_gan_day: [{ id: "s", ngay: "2026-12-18", diem: { m: "co_mat" } }], ...them,
});
const nk = (them: Partial<NhatKy> = {}): NhatKy => ({ hom_nay: NAY, buoi: [], nghi: [], so_nhan: 1, lich: { tu: "2026-09-01", den: "2027-01-08", thu: 5, ket_thuc: null }, ...them });
const ban = { ban: [], buoi_ho: [] };
async function dung(ngay: string, dd = d(), n = nk(), locale = "vi"): Promise<string> {
  const chung = { locale, org: "x", ve: "t" as const, d: dd, nhatKy: n, ban };
  const caKy = await CongCuBuoi({ ...chung, thamGia: null });
  const { prelude } = await prerender(bocLoiVan(createElement("div", null, await DiemDanhClbView({ ...chung, ngay, children: caKy })), locale));
  return new Response(prelude).text();
}
const dem = (h: string, s: string | RegExp) => h.split(s).length - 1;

describe("BN2: trang điểm danh gọn", () => {
  it("không mục nào mở sẵn, kể cả ngày tới", async () => {
    for (const ngay of [NAY, TOI]) expect(await dung(ngay)).not.toMatch(/<details[^>]* open/);
  });
  it("ngày có điểm danh: đúng một nút chính; ngày tới: không có bảng và nút chính", async () => {
    expect(dem(await dung(NAY), "btn-primary")).toBe(1);
    const toi = await dung(TOI);
    expect(dem(toi, "btn-primary")).toBe(0);
    expect(toi).not.toContain('type="radio"');
  });
  it("ngày đang xem là tiêu đề và chỉ nói một lần ngoài phần gấp", async () => {
    const ngoai = (await dung(TOI)).replace(/<details[\s\S]*?<\/details>/g, "");
    expect(ngoai).toMatch(/<h2 id="ghi">Thứ Sáu 1\/1<\/h2>/);
    expect(dem(ngoai, "1/1")).toBe(1);
  });
  it("lịch sử, nhật ký, đổi phòng, báo nghỉ nằm trong hàng gấp; mỗi nhóm chỉ mở một hàng", async () => {
    const h = await dung(NAY);
    for (const k of ["Nhật ký", "Đổi phòng", "Báo nghỉ"]) expect(h).toMatch(new RegExp(`<details class="hang-gap" name="buoi"><summary><span>${k}<`));
    for (const k of ["Điểm danh gần đây", "Ban cán sự"]) expect(h).toMatch(new RegExp(`<details class="hang-gap" name="ca-ky"><summary><span>${k}<`));
  });
  it("hàng kế hoạch cho thấy phòng và thời lượng mà không cần mở", async () => {
    const h = await dung(TOI, d(), nk({ buoi: [{ ngay: TOI, noi_dung: "Tập", dia_diem: "A204", so_phut: 90 }] }));
    expect(h).toContain('<span>Kế hoạch</span><span class="hang-gap-tt">A204, 90 phút</span>');
    expect(await dung(TOI)).toContain("<span>Kế hoạch</span></summary>"); // NM6: chưa ghi thì không có dòng nhỏ
  });
  it("học sinh vắng nhiều vẫn hiện, không bị gấp", async () => {
    const h = await dung(NAY, d({ hoc_sinh: [{ membership_id: "m", ten: "Nguyễn An", ma: "", lop: "10A1", vang_gan_day: 2 }] }));
    expect(h.replace(/<details[\s\S]*?<\/details>/g, "")).toContain('id="tra-cho"');
  });
  it("nhãn đọc màn hình giữ tên trạng thái đầy đủ khi đầu cột viết ngắn", async () => {
    expect(await dung(NAY)).toContain('aria-label="Nguyễn An: Vắng không phép"');
  });
  it("tiếng Anh dựng được, vi và en cùng khoá", async () => {
    expect(await dung(TOI, d(), nk(), "en")).toContain("Cancel session");
    const khoa = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? khoa(v, `${p}${k}.`) : [p + k]));
    expect(khoa(en.diemDanh).sort()).toEqual(khoa(viMsg.diemDanh).sort());
    expect(khoa(en.hocKy.buoi).sort()).toEqual(khoa(viMsg.hocKy.buoi).sort());
  });
});

describe("BN2: hai cột ở màn hình rộng", () => {
  const vang = d({ hoc_sinh: [{ membership_id: "m", ten: "Nguyễn An", ma: "", lop: "10A1", vang_gan_day: 2 }] });
  const cot = (h: string) => {
    const [chinh, phu] = h.split('class="cot-phu"');
    expect(chinh).toContain('class="cot-chinh"');
    return { chinh, phu };
  };
  const thuTu = (h: string, ds: string[]) => {
    const o = ds.map((x) => h.indexOf(x));
    expect(o.every((v) => v >= 0), ds.join()).toBe(true);
    expect(o).toEqual([...o].sort((a, b) => a - b));
  };
  it("ngày có điểm danh: bảng và nút lưu ở cột chính; việc của buổi, trả chỗ, cả học kỳ ở cột phụ, đúng thứ tự đọc", async () => {
    const h = await dung(NAY, vang);
    const { chinh, phu } = cot(h);
    expect(chinh).toContain("btn-primary");
    expect(chinh).not.toContain("hang-gap");
    thuTu(phu, ['id="viec-buoi"', 'id="tra-cho"', 'id="ca-ky"']);
    thuTu(h, ['id="ghi"', 'type="radio"', "btn-primary", 'id="viec-buoi"']);
  });
  it("ngày tới: việc của buổi ở cột chính, không để cột chính chỉ có một câu", async () => {
    const { chinh, phu } = cot(await dung(TOI, vang));
    expect(chinh).toContain('id="viec-buoi"');
    expect(phu).not.toContain('id="viec-buoi"');
    thuTu(phu, ['id="tra-cho"', 'id="ca-ky"']);
  });
  it("NM6: giữa ngày và bảng không còn câu «chưa được lưu» hay lối tắt; việc của buổi vẫn đứng ngay dưới nút lưu", async () => {
    const h = await dung(NAY);
    expect(h.slice(h.indexOf('id="ghi"'), h.indexOf("<table"))).not.toMatch(/chưa được lưu|#viec-buoi/);
    expect(h).toContain('id="viec-buoi"');
  });
  it("không biểu mẫu nào mất, trường ẩn đủ", async () => {
    const h = await dung(NAY, vang);
    // điểm danh, chọn ngày, nhật ký, đổi phòng, báo nghỉ, trả chỗ, ban cán sự
    expect(dem(h, "<form")).toBeGreaterThanOrEqual(7);
    for (const k of ['name="tt_m"', 'name="ms"', 'name="xac_nhan"', 'name="ngay"', 'name="phong"', 'name="ly_do"', 'name="noi_dung"']) expect(h, k).toContain(k);
  });
  it("không có em nào thì không chia cột, phần cả học kỳ vẫn còn", async () => {
    const h = await dung(NAY, d({ hoc_sinh: [] }));
    expect(h).not.toContain("hai-cot");
    expect(h).toContain('id="ca-ky"');
  });
});
