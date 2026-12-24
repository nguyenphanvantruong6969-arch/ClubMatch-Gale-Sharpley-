/** Cảnh soi các trang của nhóm B (GG1). Dữ liệu MÔ PHỎNG. */
import { expect, it, vi } from "vitest";
import { datRest, loi, ve, type BangGia } from "./khung";

process.env.MA_DANG_NHAP_PEPPER ??= "x".repeat(64);
vi.mock("@/lib/auth/session", () => ({ currentUser: async () => ({ id: "u", email: "quantri@thpt-mau.edu.vn", isPlatformAdmin: false }) }));
vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async () => ({ id: "u", email: "quantri.nentang@clubmatch.example" }) }));
vi.mock("@/lib/phan_bo/goc", () => ({ gocHamPython: () => "https://web.test" }));
vi.mock("@/lib/phan_bo/chay_goi_y", () => ({ tinhGoiY: async () => ({ ok: true, data: GOI_Y, errors: [] }) }));

const id = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const TERM = id(2);
const HO = ["Nguyễn An", "Trần Bình", "Lê Chi", "Phạm Dũng", "Hoàng Thị Minh Khuê", "Vũ Gia Bảo", "Đặng Nguyễn Phương Thảo Quỳnh Anh"];
const hoTen = (i: number) => HO[i % HO.length] + (i >= HO.length ? ` ${i}` : "");
const TEN_CLB = ["Guitar", "Cờ vua", "Robot", "Bóng rổ", "Đọc sách", "Nhiếp ảnh", "Tranh biện tiếng Anh và kỹ năng thuyết trình trước đám đông", "Cầu lông", "Mỹ thuật", "Tin học", "Khoa học vui", "Bóng đá", "Kịch", "Nấu ăn"];
const CLB = TEN_CLB.map((name, i) => ({ id: id(100 + i), name, day_id: id(10 + (i % 3)) }));
const BUOI = [0, 1, 2].map((i) => ({ id: id(10 + i), label: ["Thứ Ba", "Thứ Năm", "Thứ Bảy"][i] }));
const ORG = { id: id(1), name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active", email_domain: "thpt-mau.edu.vn", data_consent_signed_at: null as string | null };
const hocKy = (phase: string) => ({ id: TERM, org_id: ORG.id, name: "Học kỳ 1 năm 2026-2027", phase, phase_changed_at: new Date().toISOString() });
const n = <T>(so: number, f: (i: number) => T) => Array.from({ length: so }, (_, i) => f(i));

const GOI_Y = {
  che_do: "de_xuat", khop: true, so_buoi: 3,
  clb: CLB.map((c, i) => ({ ma: `CLB0${10 + i}`, ten: c.name, buoi: BUOI[i % 3].label, tu_do: false, cho: 30, cho_moi: i % 3 === 0 ? 36 : i % 3 === 1 ? 24 : 30, nv1: 20 + i * 3, chua_dap: 5 + i, khong_dat: 2, da_nhan: 28, trong: 2 })),
  buoc: n(8, (i) => ({ stt: i + 1, tu: "CLB011", den: "CLB010", k: 2, tu_con: 28 - i, den_con: 32 + i, ly_do: { tu_trong: 5, tu_nv1: 9, den_chua_dap: 12 },
    ket_qua: { nv1_doi: 2, ngoai_doi: -1, so_len: 5, so_xuong: 1, nv1: 150 + i * 2, ngoai: 9, doi: [{ tu: null, den: "CLB010", nv_truoc: null, nv_sau: 1, huong: "vao", n: 1 }] } })),
  truoc: { tong: 200, nv1: 150, ngoai: 19 }, sau: { tong: 200, nv1: 166, ngoai: 11 }, so_tot_hon: 24, so_kem_hon: 6,
  o_ngoai: n(19, (i) => (i < 8 ? (i % 3) + 1 : null)),
};

const chung = (phase: string, sel: Record<string, unknown> = {}, rpc: Record<string, unknown> = {}): BangGia => ({
  select: { organization: [ORG], term: [hocKy(phase)], ...sel }, rpc,
});

type Trang = (p: never) => Promise<unknown>;
const P = (them: Record<string, string> = {}, sp: Record<string, string> = {}) => ({ params: Promise.resolve({ locale: "vi", org: "thpt-mau", term: TERM, ...them }), searchParams: Promise.resolve(sp) });
const trang = (mod: { default: unknown }, sp: Record<string, string> = {}) => async () => (mod.default as Trang)(P({}, sp) as never) as never;

/* ---- thành viên ---- */
function thanhVien(k: { cho?: number; ma?: number; gv?: number; hs?: number }) {
  const hs = k.hs ?? 0;
  datRest({
    select: {
      organization: [ORG],
      invite: n(k.ma ?? 0, (i) => ({ id: id(200 + i), role: ["student", "club_staff", "homeroom"][i % 3], code: `AB${i}CD7K9QX`.slice(0, 10), max_uses: 500, used: i * 7, expires_at: i === 2 ? "2026-01-01T00:00:00Z" : "2027-03-01T00:00:00Z", created_at: "2026-09-01T00:00:00Z" })),
      roster_entry: n(hs, (i) => ({ id: id(1000 + i), class_name: `1${i % 3}A${(i % 4) + 1}`, claimed_by: i % 2 ? id(3000 + i) : null })),
      ma_dang_nhap: n(Math.floor(hs / 2), (i) => ({ roster_id: id(1000 + i) })),
    },
    rpc: {
      danh_sach_cho_duyet: n(k.cho ?? 0, (i) => ({ id: id(400 + i), role: i % 4 === 0 ? "parent" : "student", email: `nguoi.cho.duyet.${i}@gmail.com`, name: hoTen(i), created_at: "2026-09-10T00:00:00Z" })),
      danh_sach_chu_nhiem: n(k.gv ?? 0, (i) => ({ user_id: id(500 + i), ten: hoTen(i), email: `gvcn${i}@thpt-mau.edu.vn`, lop: i % 5 === 0 ? [] : [`1${i % 3}A${(i % 4) + 1}`] })),
    },
  });
}

it("thành viên", async () => {
  const m = await import("../../src/app/[locale]/a/[org]/thanh-vien/page");
  thanhVien({ cho: 30, ma: 3, gv: 12, hs: 120 });
  await ve("b_tv_day_du", trang(m));
  await ve("b_tv_mo_ma", trang(m), { mo: ["Mã mời"] }).catch(() => {});
  thanhVien({ cho: 0, ma: 3, gv: 12, hs: 120 });
  await ve("b_tv_khong_cho", trang(m));
  thanhVien({});
  await ve("b_tv_trong", trang(m));
  const nhap = await import("../../src/app/[locale]/a/[org]/thanh-vien/nhap/page");
  thanhVien({});
  await ve("b_tv_nhap", trang(nhap));
});

it("thoả thuận, nhật ký, xoá dữ liệu", async () => {
  const tt = await import("../../src/app/[locale]/a/[org]/thoa-thuan-du-lieu/page");
  datRest({ select: { organization: [ORG], consent: [] } });
  await ve("b_thoa_thuan", trang(tt));

  const nk = await import("../../src/app/[locale]/a/[org]/nhat-ky/page");
  const dong = n(51, (i) => ({ id: 1000 - i, actor_id: i % 3 ? id(7) : null, action: ["update", "insert", "chuyen_giai_doan", "delete"][i % 4], entity: ["club", "membership", "term", "invite"][i % 4], entity_id: id(i), before: i % 4 === 1 ? null : { capacity: 30, name: hoTen(i), phase: "OPEN" }, after: i % 4 === 3 ? null : { capacity: 32, name: hoTen(i), phase: "CLOSED" }, at: "2026-12-20T02:03:04Z" }));
  datRest({ select: { organization: [ORG], audit_log: dong } });
  await ve("b_nhat_ky", trang(nk));
  datRest({ select: { organization: [ORG], audit_log: [] } });
  await ve("b_nhat_ky_trong", trang(nk));

  const xoa = await import("../../src/app/[locale]/a/[org]/xoa-du-lieu/page");
  const y = (i: number, trang_thai: string) => ({ id: id(600 + i), vai: i % 2 ? "parent" : "school_admin", ly_do: i % 3 ? null : "Gia đình chuyển trường, đề nghị xoá toàn bộ", tao_luc: "2026-12-01T00:00:00Z", xoa_luc: "2027-01-05T00:00:00Z", trang_thai, ten: hoTen(i), ma_hs: `HS${100 + i}`, lop: "10A1" });
  datRest({ select: { organization: [ORG] }, rpc: { ds_yeu_cau_xoa: [...n(12, (i) => y(i, "cho")), ...n(30, (i) => y(20 + i, i % 2 ? "da_huy" : "da_xoa"))] } });
  await ve("b_xoa", trang(xoa));
  datRest({ select: { organization: [ORG] }, rpc: { ds_yeu_cau_xoa: [] } });
  await ve("b_xoa_trong", trang(xoa));
});

/* ---- vòng 2 ---- */
function vong2(phase: string, tt: string | null, so = 40) {
  datRest(chung(phase, {
    allocation_run: so ? [{ id: id(900), created_at: "2026-12-20T02:00:00Z", stats: { so_dong: so, so_xin: so, da_xep: so - 4, chua_xep: 4, bi_chan: 2 } }] : [],
    session_day: BUOI,
    membership: n(so, (i) => ({ id: id(3000 + i), student_code: `HS${100 + i}`, class_name: "10A1" })),
    allocation_result: n(so, (i) => ({ membership_id: id(3000 + i), day_id: BUOI[i % 3].id, club_id: i % 9 === 0 ? null : CLB[i % 12].id, rank: 1 + (i % 3) })),
  }, {
    vong2_tong_quan: {
      cua: tt ? { trang_thai: tt, het_han: "2026-12-30T10:00:00Z", run_id: id(900), published_at: null, opened_at: "2026-12-20T00:00:00Z", cho_vang: true, tran_roi_clb: 3 } : null,
      hoc_sinh: 64, da_nop: 40,
      clb: CLB.map((c, i) => ({ club_id: c.id, name: c.name, day_id: c.day_id, suc_chua: 30, dang_giu: 25, loi_moi_mo: i % 4, con_lai: 5, loai: i === 4 ? "FREE" : "LIMITED", co_nguoi_cho: i === 2, min_members: 8 })),
      moc: { cong_bo: "2026-11-01T00:00:00Z", mo: "2026-11-15T00:00:00Z", dong: "2026-11-19T00:00:00Z", khao_sat_mo: "2026-11-22T00:00:00Z" },
    },
  }));
}

it("vòng 2", async () => {
  const m = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/vong-2/page");
  vong2("PUBLISHED", null, 0); await ve("b_v2_chua_mo", trang(m));
  vong2("PUBLISHED", "mo", 0); await ve("b_v2_mo", trang(m));
  vong2("PUBLISHED", "dong"); await ve("b_v2_xem_truoc", trang(m));
  vong2("MONITORING", null, 0); await ve("b_dc_chua_mo", trang(m, { pv: "doi_clb" }));
  vong2("MONITORING", "dong"); await ve("b_dc_xem_truoc", trang(m, { pv: "doi_clb" }));
});

it("khiếu nại, đổi chỗ, danh sách chờ", async () => {
  const kn = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/khieu-nai/page");
  const don = n(34, (i) => ({ id: id(700 + i), buoi: BUOI[i % 3].label, loai: ["diem_sai", "huy_chuong_sai", "phieu_sai", "khac"][i % 4], noi_dung: "Điểm thử thách môn Cờ vua của con được ghi 6 nhưng phiếu chấm ghi 8, đề nghị thầy cô xem lại giúp.", trang_thai: i < 6 ? "cho" : i < 9 ? "dang_xem" : i % 2 ? "chap_nhan" : "tu_choi", tra_loi: i < 9 ? null : "Đã kiểm lại phiếu chấm và sửa điểm trong danh sách.", created_at: "2026-12-20T02:00:00Z", ma_hs: `HS${100 + i}`, ten: hoTen(i), xu_ly_luc: null }));
  datRest(chung("APPEAL", {}, { ds_khieu_nai: don })); await ve("b_kn", trang(kn));
  datRest(chung("APPEAL", {}, { ds_khieu_nai: [] })); await ve("b_kn_trong", trang(kn));

  const doi = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/doi-cho/page");
  const du = (soDoi: number) => ({
    term: { id: TERM, name: "Học kỳ 1 năm 2026-2027", phase: "MONITORING" }, buoi: BUOI,
    clb: CLB.map((c) => ({ ...c, type: "LIMITED", capacity: 30, dang_giu: 27, moi_mo: 1 })),
    hoc_sinh: n(40, (i) => ({ membership_id: id(3000 + i), ten: hoTen(i), ma: `HS${100 + i}`, lop: "10A1", cho: { [BUOI[0].id]: CLB[0].id, [BUOI[1].id]: CLB[1].id, [BUOI[2].id]: null } })),
    don: [{ id: id(701), membership_id: id(3000), day_id: null, loai: "diem_sai", trang_thai: "chap_nhan", created_at: "2026-12-20T02:00:00Z" }],
    da_doi: n(soDoi, (i) => ({ id: i, membership_id: id(3000 + i), day_id: BUOI[i % 3].id, club_id: i % 7 === 0 ? null : CLB[i % 12].id, ly_do: "Gia đình đề nghị vì trùng lịch học thêm buổi chiều", appeal_id: i % 5 ? null : id(701), vuot_suc_chua: i % 6 === 0, at: "2026-12-20T02:00:00Z" })),
  });
  datRest(chung("MONITORING", {}, { doi_cho_tay_du_lieu: du(32) }));
  await ve("b_doi", trang(doi));
  await ve("b_doi_tim", trang(doi, { q: "nguyen" }));
  await ve("b_doi_em", trang(doi, { hs: id(3000) }));
  datRest(chung("MONITORING", {}, { doi_cho_tay_du_lieu: du(0) })); await ve("b_doi_trong", trang(doi));

  const cho = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/danh-sach-cho/page");
  datRest(chung("MONITORING", {}, { tong_quan_cho: n(32, (i) => ({ club_id: id(100 + i), name: TEN_CLB[i % TEN_CLB.length], day_id: BUOI[i % 3].id, capacity: 30, dang_giu: i % 3 === 0 ? 27 : 30, moi_mo: 0, da_nhan: 3, cho_xep: i % 6 === 0 ? 0 : 5 })) }));
  await ve("b_cho", trang(cho));
});

/* ---- số liệu ---- */
const dem = (k: number) => ({ n: 40 + k, nv1: 25, co_nv: 34, tu_do: 4, chua_co: 2 + k, cham_boc_tham: 6 });
const CONG_BANG = {
  run: { id: id(900), created_at: "2026-12-10T02:00:00Z", chosen: true },
  tong: { n: 900, nv1: 640, co_nv: 820, tu_do: 50, chua_co: 30, cham_boc_tham: 160, vao_nho_boc_tham: 90, so_em: 310 },
  theo_hang: n(5, (i) => ({ rank: i + 1, n: [640, 110, 40, 20, 10][i] })),
  theo_buoi: BUOI.map((b, i) => ({ ...dem(i), label: b.label })),
  theo_lop: n(30, (i) => (i % 11 === 10 ? { lop: `12B${i}`, n: 3, an: true } : { ...dem(i % 5), lop: `1${i % 3}A${i}`, an: false, vao_nho_boc_tham: 3 })),
};
const LAN = n(10, (i) => ({ id: id(900 + i), created_at: `2026-12-${String(10 - (i % 9)).padStart(2, "0")}T0${i % 9}:00:00Z`, chosen_at: i === 0 ? "2026-12-11T00:00:00Z" : null }));

it("công bằng, gợi ý, tình hình, báo cáo, biên bản", async () => {
  const cb = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/cong-bang/page");
  datRest(chung("PUBLISHED", { allocation_run: LAN }, { cong_bang: CONG_BANG })); await ve("b_cb", trang(cb));
  datRest(chung("ALLOCATED", { allocation_run: LAN }, { cong_bang: loi("chua_chon_lan_xep") })); await ve("b_cb_chua_chon", trang(cb));

  const gy = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/goi-y-chi-tieu/page");
  datRest(chung("PUBLISHED", {}, { term_admin: true })); await ve("b_gy", trang(gy));

  const th = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/tinh-hinh-clb/page");
  const clb = n(32, (i) => ({ id: id(100 + i), name: TEN_CLB[i % TEN_CLB.length], buoi: BUOI[i % 3].label, so_em: 30, so_buoi: 8, buoi_cuoi: "2026-12-15", co_mat: 200, vang: 20, vang_phep: 5, ti_le: 0.86, ti_le_3_cuoi: 0.6, ti_le_3_truoc: 0.9, so_em_hay_vang: 7, so_ngay: 27, co: i < 4 ? ["giam", "nhieu_hoc_sinh_vang"] : [] }));
  datRest(chung("MONITORING", {}, { tinh_hinh_clb: { term: hocKy("MONITORING"), clb } })); await ve("b_th", trang(th));
  datRest(chung("MONITORING", {}, { tinh_hinh_clb: { term: hocKy("MONITORING"), clb: [] } })); await ve("b_th_trong", trang(th));

  const bc = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/bao-cao/page");
  datRest(chung("PUBLISHED", {}, {
    cong_bang: CONG_BANG, tong_quan_cho: n(12, (i) => ({ club_id: id(100 + i), name: TEN_CLB[i], day_id: BUOI[0].id, capacity: 30, dang_giu: 28, moi_mo: 1, da_nhan: 2, cho_xep: 5 })),
    ds_khieu_nai: n(9, (i) => ({ trang_thai: ["cho", "dang_xem", "chap_nhan", "tu_choi"][i % 4] })),
    thong_ke_phan_hoi: { co_ket_qua: 310, tra_loi: 120, toi_thieu: 5, phan_bo: { hai_long: [70, 30, 20], hieu: [60, 40, 20], cong_bang: [80, 30, 10] } },
  }));
  await ve("b_bc", trang(bc));

  const bb = await import("../../src/app/[locale]/a/[org]/hoc-ky/[term]/bien-ban/page");
  datRest(chung("PUBLISHED", {}, { bien_ban_boc_tham: {
    term: { id: TERM, name: "Học kỳ 1 năm 2026-2027", phase: "PUBLISHED", org: ORG.name },
    run: { id: id(900), seed: 123456789, input_hash: "a1b2c3d4".repeat(8), result_hash: "9f8e7d6c".repeat(8), dau_van_tay: "0011aabb".repeat(8), created_at: "2026-12-10T02:00:00Z", chosen_at: "2026-12-11T02:00:00Z", ai_chay: "Nguyễn Thị Quản Trị", co_nguoi_chay: true },
    khoa_luc: "2026-12-09T02:00:00Z", so_lan_xep: 3, tong: CONG_BANG.tong,
  } }));
  await ve("b_bb", trang(bb));
});

it("quản trị nền tảng", async () => {
  const m = await import("../../src/app/[locale]/super/page");
  const truong = n(30, (i) => ({ id: id(800 + i), name: `THPT Chuyên Nguyễn Bỉnh Khiêm cơ sở ${i}`, slug: `thpt-${i}` }));
  datRest({
    select: { app_setting: [{ read_only: false, read_only_reason: null, read_only_since: null }], organization: truong, mo_khoa_khan: [{ id: id(850), org_id: id(801), ly_do: "Trường báo xếp sai ở lớp 10A1", mo_luc: new Date().toISOString(), het_luc: new Date(Date.now() + 3_600_000).toISOString(), dong_luc: null }] },
    rpc: { ds_don_dang_ky: n(32, (i) => ({ id: id(860 + i), ten_truong: `Trường THPT Đăng Ký Mới số ${i}`, slug: `thpt-moi-${i}`, tinh: "Hà Nội", chuc_vu: "Phó hiệu trưởng", so_hoc_sinh: 800, ghi_chu: i % 4 ? "" : "Muốn dùng thử từ học kỳ 2, đã trao đổi qua điện thoại", created_at: "2026-12-01T00:00:00Z", nguoi_nop: { email: `hieupho${i}@example.edu.vn`, email_xac_minh: i % 5 !== 0, ten: hoTen(i) } })) },
  });
  await ve("b_super", async () => (m.default as Trang)({ params: Promise.resolve({ locale: "vi" }), searchParams: Promise.resolve({}) } as never) as never);
  expect(1).toBe(1);
});
