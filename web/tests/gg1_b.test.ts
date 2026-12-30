/** GG1 nhóm B: trang quản trị gọn lại, không mất biểu mẫu hay đường dẫn, nhiều nhất một nút chính. Dữ liệu MÔ PHỎNG. */
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { prerender } from "react-dom/static";
import { bocLoiVan } from "./ve_co_loi_van";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";

const tai = vi.hoisted(() => ({ select: {} as Record<string, unknown>, rpc: {} as Record<string, unknown> }));
vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getMessages: async () => ({}),
  getLocale: async () => "vi",
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: (locale === "en" ? en : viMsg) as never, namespace: namespace as never, timeZone: "Asia/Ho_Chi_Minh" }),
}));
/** Mọi server action thành một chuỗi mang tên nó, để đếm biểu mẫu. */
const hanhDong = vi.hoisted(() => (ten: string[]) => Object.fromEntries(ten.map((t) => [t, `/act/${t}`])));
vi.mock("@/app/[locale]/a/[org]/thanh-vien/actions", () => hanhDong(["duyetAction", "tuChoiAction", "taoMaAction", "xoaMaAction", "luuLopChuNhiemAction", "luuTenMienAction", "nhapAction"]));
vi.mock("@/app/[locale]/a/[org]/hoc-ky/[term]/vong-2/actions", () => hanhDong(["moVong2Action", "dongVong2Action", "xepVong2Action", "congBoVong2Action"]));
vi.mock("@/app/[locale]/a/[org]/hoc-ky/[term]/khieu-nai/actions", () => hanhDong(["xuLyKhieuNaiAction"]));
vi.mock("@/app/[locale]/a/[org]/hoc-ky/[term]/doi-cho/actions", () => hanhDong(["doiChoTayAction"]));
vi.mock("@/app/[locale]/a/[org]/xoa-du-lieu/actions", () => hanhDong(["yeuCauXoaAction", "huyYeuCauXoaAction"]));
vi.mock("@/app/[locale]/a/[org]/thoa-thuan-du-lieu/actions", () => hanhDong(["kyThoaThuanAction"]));
vi.mock("@/app/[locale]/super/actions", () => hanhDong(["datCheDoAction", "moKhoaAction", "dongMoKhoaAction", "duyetDonAction", "tuChoiDonAction"]));
vi.mock("@/lib/auth/phien", () => ({
  layPhien: async () => ({
    uid: "u", token: "t",
    rest: {
      select: async (ten: string) => ({ ok: true, data: tai.select[ten] ?? [], errors: [] }),
      rpc: async (ten: string) => ({ ok: true, data: tai.rpc[ten] ?? null, errors: [] }),
    },
  }),
}));
vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async () => ({ id: "u", email: "pa@example.vn" }) }));
vi.mock("@/lib/auth/session", () => ({ currentUser: async () => ({ isPlatformAdmin: true }) }));
vi.mock("@/i18n/navigation", () => ({ Link: (p: object) => createElement("a", p), getPathname: () => "/join" }));
vi.mock("@/components/DraftBanner", () => ({ default: () => null }));

import ThanhVien from "../src/app/[locale]/a/[org]/thanh-vien/page";
import Vong2 from "../src/app/[locale]/a/[org]/hoc-ky/[term]/vong-2/page";
import KhieuNai from "../src/app/[locale]/a/[org]/hoc-ky/[term]/khieu-nai/page";
import DoiCho from "../src/app/[locale]/a/[org]/hoc-ky/[term]/doi-cho/page";
import CongBang from "../src/app/[locale]/a/[org]/hoc-ky/[term]/cong-bang/page";
import TinhHinh from "../src/app/[locale]/a/[org]/hoc-ky/[term]/tinh-hinh-clb/page";
import NhatKy from "../src/app/[locale]/a/[org]/nhat-ky/page";
import XoaDuLieu from "../src/app/[locale]/a/[org]/xoa-du-lieu/page";
import ThoaThuan from "../src/app/[locale]/a/[org]/thoa-thuan-du-lieu/page";
import Super from "../src/app/[locale]/super/page";
import BaoCaoView from "../src/components/bien_ban/BaoCaoView";
import BienBanView from "../src/components/bien_ban/BienBanView";

const id = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const TERM = id(2);
const to = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
function dat(phase: string, select: Record<string, unknown> = {}, rpc: Record<string, unknown> = {}) {
  tai.select = {
    organization: [{ id: id(1), name: "THPT Thử", slug: "thu", status: "active", email_domain: "thu.edu.vn", data_consent_signed_at: null }],
    term: [{ id: TERM, org_id: id(1), name: "Học kỳ 1", phase, phase_changed_at: new Date().toISOString() }],
    ...select,
  };
  tai.rpc = rpc;
}
type Trang = (p: never) => Promise<unknown>;
async function dung(T: unknown, sp: Record<string, string> = {}, locale = "vi"): Promise<string> {
  const noi = await (T as Trang)({ params: Promise.resolve({ locale, org: "thu", term: TERM }), searchParams: Promise.resolve(sp) } as never);
  const { prelude } = await prerender(bocLoiVan(noi as never, locale));
  return new Response(prelude).text();
}
const dem = (h: string, s: string | RegExp) => h.split(s).length - 1;
/** Phần thấy được khi chưa mở hàng nào: bỏ nội dung mọi <details> đóng, giữ <summary>. */
function thay(h: string): string {
  let ra = h;
  for (let truoc = ""; truoc !== ra; ) {
    truoc = ra;
    ra = ra.replace(/<details(?![^>]* open)[^>]*><summary([^>]*)>((?:(?!<details)[\s\S])*?)<\/summary>(?:(?!<details)[\s\S])*?<\/details>/g, "<summary$1>$2</summary>");
  }
  return ra;
}
const motNutChinh = (h: string) => expect(dem(thay(h), "btn-primary")).toBeLessThanOrEqual(1);
const coHanhDong = (h: string, ten: string[]) => { for (const t of ten) expect(h, t).toContain(`/act/${t}`); };

describe("GG1 thành viên", () => {
  const du = (cho: number) => dat("OPEN", {
    invite: [{ id: id(5), role: "student", code: "ABC123", max_uses: 500, used: 1, expires_at: null }],
    roster_entry: [{ id: id(6), class_name: "10A1", claimed_by: null }],
  }, {
    danh_sach_cho_duyet: to(cho, (i) => ({ id: id(100 + i), role: "student", email: `a${i}@x.vn`, name: `Học sinh ${i}`, created_at: "2026-09-01T00:00:00Z" })),
    danh_sach_chu_nhiem: [{ user_id: id(7), ten: "Cô Lan", email: "lan@x.vn", lop: ["10A1"] }, { user_id: id(8), ten: "Thầy Minh", email: "m@x.vn", lop: [] }],
  });
  it("có người chờ: đứng đầu, giữ nút chính; việc ít dùng gấp và vẫn đọc được tình trạng", async () => {
    du(30);
    const h = await dung(ThanhVien);
    motNutChinh(h);
    const v = thay(h);
    expect(v).toContain("Học sinh 29");
    expect(v.indexOf('id="cho"')).toBeLessThan(v.indexOf('id="ds"'));
    for (const s of ["0/1 có mã", "1 mã đang dùng", "2 người, 1 chưa gán lớp", "thu.edu.vn"]) expect(v).toContain(s);
    for (const s of ["ABC123", 'name="lop"', 'name="ten_mien"']) expect(v).not.toContain(s);
    coHanhDong(h, ["duyetAction", "tuChoiAction", "taoMaAction", "xoaMaAction", "luuLopChuNhiemAction", "luuTenMienAction"]);
    expect(h).toContain('href="/a/thu/thanh-vien/nhap"');
    expect(h).toContain("/api/ma-dang-nhap/phat");
  });
  it("không ai chờ: một dòng, nút nhập danh sách là nút chính", async () => {
    du(0);
    const h = await dung(ThanhVien);
    expect(h).toContain(viMsg.thanhVien.choRong);
    expect(h).not.toContain('id="cho"');
    expect(thay(h)).toMatch(/btn btn-primary" href="\/a\/thu\/thanh-vien\/nhap"/);
    motNutChinh(h);
  });
});

describe("GG1 vòng 2", () => {
  const du = (tt: string | null, phase = "PUBLISHED") => dat(phase,
    { allocation_run: tt === "dong" ? [{ id: id(9), created_at: "2026-12-20T00:00:00Z", stats: { da_xep: 1, chua_xep: 0 } }] : [] },
    { vong2_tong_quan: { cua: tt ? { trang_thai: tt, het_han: null, run_id: id(9), cho_vang: false, tran_roi_clb: 3 } : null, hoc_sinh: 5, da_nop: 2, clb: [{ club_id: id(3), name: "Cờ vua", day_id: id(4), suc_chua: 30, dang_giu: 25, loi_moi_mo: 0, con_lai: 5 }] } });
  it.each([[null, ["moVong2Action"]], ["mo", ["dongVong2Action"]], ["dong", ["moVong2Action", "xepVong2Action", "congBoVong2Action"]]] as const)(
    "trạng thái %s: đúng một nút chính, bảng chỗ gấp", async (tt, ten) => {
      du(tt);
      for (const sp of [{}, { pv: "doi_clb" }] as Record<string, string>[]) {
        if (sp.pv) du(tt, "MONITORING");
        const h = await dung(Vong2, sp);
        motNutChinh(h);
        expect(thay(h)).not.toContain("Cờ vua");
        expect(h).toContain("Cờ vua");
        expect(h).toContain("?pv=doi_clb");
      }
      du(tt);
      coHanhDong(await dung(Vong2), [...ten]);
    });
  it("đổi CLB: giới hạn đang áp dụng đọc được khi phần tuỳ chọn còn gấp", async () => {
    du(null, "MONITORING");
    const h = await dung(Vong2, { pv: "doi_clb" });
    expect(thay(h)).toContain("Rời mỗi câu lạc bộ: 3, vắng: không");
    for (const n of ['name="cho_vang"', 'name="tran_roi"', 'name="het_han"', 'name="pham_vi"']) expect(h).toContain(n);
  });
});

describe("GG1 báo sai dữ liệu", () => {
  it("đơn chưa xử lý đọc được và đứng trước, ô trả lời và đơn đã trả lời gấp", async () => {
    dat("APPEAL", {}, { ds_khieu_nai: to(12, (i) => ({ id: id(200 + i), buoi: "Thứ Ba", loai: "khac", noi_dung: `Nội dung đơn ${i}.`, trang_thai: i < 3 ? "chap_nhan" : "cho", tra_loi: null, created_at: "2026-12-01T00:00:00Z", ma_hs: null, ten: "" })) });
    const h = await dung(KhieuNai);
    const v = thay(h);
    expect(v).toContain("Nội dung đơn 11.");
    expect(v).not.toContain("Nội dung đơn 0.");
    expect(v).not.toContain("<textarea");
    expect(v).not.toContain("Chấp nhận đơn không tự đổi kết quả"); // NM6: Truong gạch câu này
    expect(dem(h, 'action="/act/xuLyKhieuNaiAction"')).toBe(9);
    expect(h).toContain(`/a/thu/hoc-ky/${TERM}/doi-cho?don=${id(200)}`);
    expect(h).toContain(`/a/thu/hoc-ky/${TERM}/phan-bo`);
    motNutChinh(h);
  });
});

describe("GG1 đổi chỗ, công bằng, tình hình", () => {
  it("LB4: một biểu mẫu cho mọi buổi, thấy ngay; chỗ hiện tại của từng buổi đọc được", async () => {
    dat("MONITORING", {}, { doi_cho_tay_du_lieu: {
      term: { id: TERM, name: "HK1", phase: "MONITORING" }, buoi: [{ id: id(4), label: "Thứ Ba" }, { id: id(5), label: "Thứ Năm" }],
      clb: [{ id: id(3), name: "Cờ vua", day_id: id(4), type: "FREE", capacity: null, dang_giu: 0, moi_mo: 0 }],
      hoc_sinh: [{ membership_id: id(6), ten: "An", ma: "HS1", lop: "10A1", cho: { [id(4)]: id(3), [id(5)]: null } }], don: [], da_doi: [],
    } });
    const h = await dung(DoiCho, { hs: id(6) });
    expect(dem(h, 'action="/act/doiChoTayAction"')).toBe(1);
    expect(thay(h)).toContain("Chỗ hiện tại: Cờ vua");
    expect(thay(h)).toContain("<textarea");
    // Mỗi buổi một nhóm lựa chọn; bỏ chỗ chỉ có ở buổi đang có chỗ, và câu lạc bộ đang giữ không đứng trong danh sách.
    expect(dem(h, "<optgroup")).toBe(2);
    expect(h).toContain(`value="${id(4)}:bo"`);
    expect(h).not.toContain(`value="${id(5)}:bo"`);
    expect(h).not.toContain(`value="${id(4)}:${id(3)}"`);
    motNutChinh(h);
  });
  it("công bằng: số liệu vẫn hiện, chỉ phần chọn lần xếp gấp", async () => {
    const d = { n: 10, nv1: 6, co_nv: 8, tu_do: 1, chua_co: 1, cham_boc_tham: 2 };
    dat("PUBLISHED", { allocation_run: [{ id: id(9), created_at: "2026-12-01T00:00:00Z", chosen_at: "2026-12-02T00:00:00Z" }, { id: id(10), created_at: "2026-12-01T00:00:00Z", chosen_at: null }] },
      { cong_bang: { run: { id: id(9), created_at: "2026-12-01T00:00:00Z", chosen: true }, tong: { ...d, vao_nho_boc_tham: 1, so_em: 10 }, theo_hang: [{ rank: 1, n: 6 }], theo_buoi: [{ ...d, label: "Thứ Ba" }], theo_lop: [{ lop: "12B", n: 3, an: true }] } });
    const h = await dung(CongBang);
    const v = thay(h);
    for (const s of ['id="cb-tong"', 'id="cb-hang"', 'id="cb-buoi"', 'id="cb-lop"']) expect(v).toContain(s);
    expect(v).not.toContain(`?lan=${id(10)}`);
    expect(h).toContain(`?lan=${id(10)}`);
    expect(v).toContain("(60%)");
    expect(await dung(CongBang, {}, "en")).toContain("(60%)");
    expect(h).not.toContain("phần trăm)");
  });
  it("tình hình: CLB cần xem hiện, còn lại gấp", async () => {
    const c = (i: number, co: string[]) => ({ id: id(300 + i), name: `CLB số ${i}`, buoi: null, so_em: 9, so_buoi: 0, buoi_cuoi: null, ti_le: null, ti_le_3_cuoi: null, ti_le_3_truoc: null, so_em_hay_vang: 0, so_ngay: 20, co });
    dat("MONITORING", {}, { tinh_hinh_clb: { term: {}, clb: [c(1, ["lau_chua_diem_danh"]), c(2, [])] } });
    const h = await dung(TinhHinh);
    expect(thay(h)).toContain("CLB số 1");
    expect(thay(h)).not.toContain("CLB số 2");
    expect(h).toContain(`/ho-so-clb/${id(302)}`);
    expect(h).toContain(`/diem-danh/${id(301)}`);
  });
});

describe("GG1 nhật ký, xoá dữ liệu, thoả thuận, quản trị nền tảng", () => {
  it("nhật ký: mỗi dòng một hàng gấp; bộ lọc và kiểm chuỗi còn", async () => {
    dat("OPEN", { audit_log: to(51, (i) => ({ id: i, actor_id: null, action: "update", entity: "club", before: { capacity: 1 }, after: { capacity: 2 }, at: "2026-12-01T00:00:00Z" })) });
    const h = await dung(NhatKy);
    expect(dem(h, '<details class="hang-gap"')).toBe(51);
    expect(thay(h)).not.toContain("capacity");
    for (const s of ['name="action"', 'name="tu"', 'name="den"', "?kiem=chuoi#chuoi-bam", "trang=2"]) expect(h).toContain(s);
  });
  it("xoá dữ liệu: hạn xoá hiện trên từng hàng, đơn đã xử lý gấp, một nút chính", async () => {
    const y = (i: number, trang_thai: string) => ({ id: id(400 + i), vai: "parent", ly_do: null, tao_luc: "2026-12-01T00:00:00Z", xoa_luc: "2099-01-01T00:00:00Z", trang_thai, ten: `Bạn ${i}`, ma_hs: "HS", lop: "10A1" });
    dat("OPEN", {}, { ds_yeu_cau_xoa: [y(1, "cho"), y(2, "da_huy")] });
    const h = await dung(XoaDuLieu);
    expect(thay(h)).toContain("xoá hẳn vào");
    expect(thay(h)).not.toContain("Đã huỷ,");
    for (const k of ["buoc1", "buoc2", "buoc3"] as const) expect(thay(h)).toContain(viMsg.xoaDuLieu[k]);
    coHanhDong(h, ["yeuCauXoaAction", "huyYeuCauXoaAction"]);
    motNutChinh(h);
  });
  it("thoả thuận: đủ mọi điều nguyên văn, ô ký không gấp", async () => {
    dat("PRECHECK");
    const h = thay(await dung(ThoaThuan));
    for (const d of viMsg.thoaThuan.dieu) expect(h).toContain(d.title);
    expect(h).toContain("/act/kyThoaThuanAction");
    motNutChinh(h);
  });
  it.each([false, true])("quản trị nền tảng (chỉ đọc %s): đơn chờ hiện cả email chưa xác minh, biểu mẫu gấp", async (bat) => {
    dat("OPEN", {
      app_setting: [{ read_only: bat, read_only_reason: null, read_only_since: null }],
      organization: [{ id: id(1), name: "THPT Thử", slug: "thu" }],
      mo_khoa_khan: [{ id: id(8), org_id: id(1), ly_do: "Sự cố", mo_luc: new Date().toISOString(), het_luc: new Date(Date.now() + 3_600_000).toISOString(), dong_luc: null }],
    }, { ds_don_dang_ky: [{ id: id(7), ten_truong: "THPT Mới", slug: "moi", tinh: "Huế", chuc_vu: "HT", so_hoc_sinh: 1, ghi_chu: "", created_at: "2026-12-01T00:00:00Z", nguoi_nop: { email: "a@b.vn", email_xac_minh: false, ten: "A" } }] });
    const h = await dung(Super);
    const v = thay(h);
    expect(v).toContain("Email CHƯA xác minh");
    expect(v).toContain("/act/dongMoKhoaAction");
    expect(v).not.toContain("/act/duyetDonAction");
    expect(v.includes("/act/datCheDoAction")).toBe(bat);
    coHanhDong(h, ["datCheDoAction", "moKhoaAction", "dongMoKhoaAction", "duyetDonAction", "tuChoiDonAction"]);
    expect(h).toContain('href="/sign-out"');
    motNutChinh(h);
  });
});

describe("GG1 tài liệu in: không gấp gì, giấy đủ như màn hình", () => {
  const xem = async (noi: unknown) => new Response((await prerender(noi as never)).prelude).text();
  it("báo cáo và biên bản không có <details>, đủ mọi mục", async () => {
    const bc = await xem(await BaoCaoView({ locale: "vi", tenHocKy: "HK1", chinhThuc: false, b: {
      luot: 1, soEm: 1, nv1: 1, nv1Ti: 1, top2: 1, top2Ti: 1, coNv: 1, nvSau: 0, tuDo: 0, tuDoTi: 0, chuaCo: 0, chuaCoTi: 0,
      cho: { choXep: 0, dangGiu: 0, daNhan: 0 }, khieuNai: { tong: 0, cho: 0, dangXem: 0, chapNhan: 0, tuChoi: 0 }, phanHoi: null,
    } }));
    const bb = await xem(await BienBanView({ locale: "vi", d: {
      term: { id: "t", name: "HK1", phase: "PUBLISHED", org: "THPT" }, khoa_luc: null, so_lan_xep: 1,
      run: { id: "r", seed: 1, input_hash: "a", result_hash: "b", dau_van_tay: null, created_at: "2026-12-01T00:00:00Z", chosen_at: null, ai_chay: "", co_nguoi_chay: false },
      tong: { n: 1, nv1: 1, co_nv: 1, tu_do: 0, chua_co: 0, cham_boc_tham: 0, vao_nho_boc_tham: 0, so_em: 1 },
    } }));
    for (const h of [bc, bb]) expect(h).not.toMatch(/<details|hang-gap/);
    for (const k of ["bc-xep", "bc-cho", "bc-kn"]) expect(bc).toContain(`id="${k}"`);
    expect(bc).toContain(viMsg.bs3.baoCao.ghiChu);
    for (const s of [viMsg.bs3.bienBan.giaiThichHat, viMsg.bs3.bienBan.ghiChuDem, viMsg.bs3.bienBan.kyTen]) expect(bb).toContain(s);
  });
  it("CSS in không ẩn gì ngoài phần điều hướng", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toMatch(/@media print \{\s*header, footer, nav, \.no-print, \.read-only-bar, \.draft-banner \{ display: none !important; \}/);
  });
});

describe("GG1 nhật ký: mọi đối tượng SQL ghi đều có tên", () => {
  const DOI_TUONG = ["organization", "membership", "invite", "term", "session_day", "club", "club_staff", "reserve_group", "reserve_member",
    "challenge", "question", "ma_dang_nhap", "guardian_link", "app_setting", "club_event", "appeal", "seat_offer", "parent_link_code",
    "consent", "club_ban_giao", "school_application"];
  it.each([["vi", viMsg], ["en", en]] as const)("%s", (_, m) => {
    for (const k of DOI_TUONG) expect((m.nhatKy.doiTuong as Record<string, string>)[k], k).toBeTruthy();
  });
});

describe("GG1 vi và en cùng khoá", () => {
  const khoa = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? khoa(v, `${p}${k}.`) : [p + k]));
  it.each(["thanhVien", "maDangNhap", "bs2", "nhatKy", "moKhoa", "chiDoc", "dangKyTruong", "xoaDuLieu"] as const)("%s", (k) => {
    expect(khoa(en[k]).sort()).toEqual(khoa(viMsg[k]).sort());
  });
});
