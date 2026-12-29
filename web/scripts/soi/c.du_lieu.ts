/** Dữ liệu giả và danh sách cảnh nhóm C; dùng chung cho `c.render.ts` và `tests/gg1_c.test.ts`. */
import type { ReactNode } from "react";
import { bayGioVN } from "../../src/lib/hoc_sinh/trang_chu";
import { datRest, type BangGia } from "./gia";

import TrangChu from "../../src/app/[locale]/t/[org]/page";
import DdDs from "../../src/app/[locale]/t/[org]/diem-danh/page";
import TtDs from "../../src/app/[locale]/t/[org]/thu-thach/page";
import TtSoan from "../../src/app/[locale]/t/[org]/thu-thach/[club]/page";
import TtCham from "../../src/app/[locale]/t/[org]/thu-thach/[club]/cham/page";
import TtKq from "../../src/app/[locale]/t/[org]/thu-thach/[club]/ket-qua/page";
import TtXem from "../../src/app/[locale]/t/[org]/thu-thach/[club]/xem-thu/page";
import DanhSach from "../../src/app/[locale]/t/[org]/danh-sach/page";
import Phieu from "../../src/app/[locale]/t/[org]/phieu/page";
import Lop from "../../src/app/[locale]/t/[org]/lop/page";
import TbDs from "../../src/app/[locale]/t/[org]/thong-bao-clb/page";
import TbClb from "../../src/app/[locale]/t/[org]/thong-bao-clb/[club]/page";
import HoSo from "../../src/app/[locale]/t/[org]/ho-so-clb/[club]/page";
import SkDs from "../../src/app/[locale]/t/[org]/su-kien/page";
import SkCt from "../../src/app/[locale]/t/[org]/su-kien/[id]/page";
import ADanhSach from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/danh-sach/page";
import APhieu from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/phieu/page";
import ADd from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/diem-danh/page";
import ATbDs from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/thong-bao-clb/page";
import ATbClb from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/thong-bao-clb/[club]/page";
import AHoSo from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/ho-so-clb/[club]/page";
import ASkDs from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/su-kien/page";
import ASkCt from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/su-kien/[id]/page";

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const CLB = uid(1), KY = uid(2), SK = uid(3), DAY = uid(4);
const ORG = "thpt-mau";
const congNgay = (n: number) => bayGioVN(new Date(Date.now() + n * 86_400_000)).ngay;
const HOM_NAY = congNgay(0);
const DAI = "Câu lạc bộ Nghiên cứu Khoa học Kỹ thuật và Khởi nghiệp Sáng tạo Học sinh Trung học";
const TEN_CLB = [DAI, "Guitar", "Bóng rổ", "Cờ vua", "Tranh biện", "Robotics", "Nhiếp ảnh", "Văn học", "Tiếng Anh", "Mỹ thuật", "Bơi lội", "Kịch"];
const HO = ["Nguyễn An", "Trần Bình", "Lê Chi", "Phạm Dũng", "Hoàng Thị Minh Khuê", "Vũ Gia Bảo", "Đỗ Thảo Nguyên", "Bùi Quang Huy"];
const ten = (i: number) => HO[i % HO.length] + (i >= HO.length ? ` ${i}` : "");

const org = [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: ORG, status: "active" }];
const hk = (phase: string, id = KY) => ({ id, org_id: "o", name: "Học kỳ 1 năm 2026-2027", phase, opens_at: "2026-09-01", closes_at: "2026-09-15", copied_from: null });
const clb = (i: number, o: Record<string, unknown> = {}) => ({
  id: i === 0 ? CLB : uid(100 + i), term_id: KY, day_id: DAY, name: TEN_CLB[i % TEN_CLB.length], description: i % 2 ? "Tập hằng tuần." : "", type: i % 3 === 0 ? "SELECTIVE" : "LIMITED",
  capacity: 30, room_capacity: null, min_members: 10, max_groups: 1, approved: true, setup_answers: { lich_sinh_hoat: "Thứ Sáu 16:00, phòng A204", ly_do_gioi_han: "Phòng chỉ 30 chỗ", loai_thu_thach: "TRAC_NGHIEM", diem_san: 5 }, ...o,
});
const NV = { club_staff: Array.from({ length: 3 }, (_, i) => ({ club_id: clb(i).id })), organization: org };

function dat(b: BangGia) {
  return () => datRest({ select: { organization: org, ...b.select }, rpc: b.rpc });
}

// ------------------------------------------------------------------ trang đầu và danh sách
function home(phase: string, so = 3): BangGia {
  const cs = Array.from({ length: so }, (_, i) => clb(i, phase === "SETUP" && i > 0 ? { setup_answers: {} } : {}));
  return {
    select: { club_staff: cs.map((c) => ({ club_id: c.id })), club: cs, homeroom_class: [{ class_name: "10A1" }], term: [hk(phase)], session_day: [{ id: DAY, label: "Thứ Sáu" }], club_gioi_thieu: [] },
    rpc: {
      clb_diem_danh: { term: hk(phase), clb: cs.map((c, i) => ({ id: c.id, name: c.name, day_id: DAY, so_em: 30 + i, so_buoi: 6, can_xem: i })) },
      nhu_cau_clb: cs.map((c) => ({ club_id: c.id, nv1: 41, chon: 77, cho: 30 })), lich_cua_toi: { tu: congNgay(-30), den: congNgay(90), muc: [] },
    },
  };
}
const dsDiemDanh = (so: number): BangGia => ({
  select: { term: [hk("MONITORING")] },
  rpc: { clb_diem_danh: { term: hk("MONITORING"), clb: Array.from({ length: so }, (_, i) => ({ id: clb(i).id, name: clb(i).name, day_id: DAY, so_em: 30 + i, so_buoi: 6, can_xem: i % 3 })) } },
});

// ------------------------------------------------------------------ thử thách
const thuThach = (kind: "QUIZ" | "MEDIA") => ({
  id: uid(5), club_id: CLB, kind, title: "Kiểm tra đầu vào", duration_sec: 600, per_question_sec: 60, pass_mark: 5,
  opens_at: "2026-09-01T01:00:00Z", closes_at: "2026-09-10T10:00:00Z", mix: { easy: 4, medium: 4, hard: 2 }, first_session_check: false, fast_threshold_ms: 3000,
});
const cauHoi = (kind: "QUIZ" | "MEDIA", so: number) => Array.from({ length: so }, (_, i) => ({
  id: uid(200 + i), kind: kind === "MEDIA" ? "upload" : i % 10 === 0 ? "numeric" : "mcq",
  body: { stem: `Câu ${i + 1}: Một vật chuyển động thẳng đều với vận tốc bao nhiêu thì đi được 120 km trong hai giờ liên tục?`, options: ["40 km/h", "60 km/h", "80 km/h", "100 km/h"] },
  difficulty: ["easy", "medium", "hard"][i % 3], bank_group: null, points: 1, sort: i, voided_at: null,
}));
function soan(kind: "QUIZ" | "MEDIA", so: number, o: { sua?: boolean; co?: boolean; phase?: string } = {}): BangGia {
  return {
    select: { club: [clb(0)], term: [hk(o.phase ?? "OPEN")], challenge: o.co === false ? [] : [thuThach(kind)], question: cauHoi(kind, so) },
    rpc: { challenge_manage: true, challenge_editable: o.sua ?? true },
  };
}
const TT = ["GRADED", "BELOW_PASS", "NOT_ATTEMPTED", "IN_PROGRESS", "PENDING"];
function ketQua(kind: "QUIZ" | "MEDIA", so: number): BangGia {
  return {
    select: { club: [clb(0)], term: [hk("CLOSED")], challenge: [thuThach(kind)] },
    rpc: {
      chot_qua_han: { da_chot: 0 }, term_admin: true,
      bang_diem_thu_thach: Array.from({ length: so }, (_, i) => ({ membership_id: `m${i}`, student_code: `HS${100 + i}`, full_name: ten(i), class_name: "10A1", attempt_no: 1, final_score: TT[i % 5] === "NOT_ATTEMPTED" ? null : i % 11, source: i === 2 ? "import" : "auto", status: TT[i % 5] })),
      phan_tich_cau_hoi: {
        kind, n_attempts: so, min_n_flag: 10, min_n_discrimination: 20,
        items: kind === "QUIZ" ? cauHoi(kind, 14).map((c, i) => ({ question_id: c.id, kind: "mcq", difficulty: c.difficulty, stem: c.body.stem, voided: i === 6, n_seen: 25, pct_correct: 0.55, discrimination: 0.3, flags: i === 1 ? ["too_hard"] : i === 4 ? ["negative_discrimination"] : [] })) : [],
        grader_gap: kind === "MEDIA" ? { n_pairs: 12, avg_gap: 1.8, warning: true, n_assigned: 30, n_pending: 6 } : null,
      },
    },
  };
}
const hangDoi = (so: number): BangGia => ({
  select: { club: [{ id: CLB, name: DAI }], challenge: [thuThach("MEDIA")] },
  rpc: { hang_doi_cham: Array.from({ length: so }, (_, i) => ({ attempt_id: uid(300 + i), ma: `B${String(i + 1).padStart(3, "0")}`, slot: 1, my_score: i < so / 3 ? 7 : null, media: [{ question_id: uid(200), stem: "Quay video dưới 30 giây giới thiệu một thí nghiệm.", path: null, media: "video", duration_s: 24 }] })) },
});

// ------------------------------------------------------------------ danh sách, phiếu, lớp
const hsXep = (so: number) => Array.from({ length: so }, (_, i) => ({ k: i, day_id: DAY, club_id: clb(i % 3).id, ten: ten(i), ma: `HS${100 + i}`, lop: i % 2 ? "10A1" : "10A2" }));
const danhSach = (so: number): BangGia => ({
  select: { term: [hk("PUBLISHED"), hk("ARCHIVED", uid(9))] },
  rpc: { danh_sach_xep: { term: hk("PUBLISHED"), pham_vi: "giao_vien", clb_phu_trach: [clb(0).id, clb(1).id, clb(2).id], lop_duoc_gan: ["10A1", "10A2"], buoi: [{ id: DAY, label: "Thứ Sáu" }], clb: [0, 1, 2].map((i) => ({ id: clb(i).id, name: clb(i).name, day_id: DAY })), hoc_sinh: hsXep(so) } },
});
const phieu = (so: number): BangGia => ({
  select: { term: [hk("PUBLISHED")] },
  rpc: { phieu_giai_trinh: { term: hk("PUBLISHED"), pham_vi: "han_che", buoi: [{ id: DAY, label: "Thứ Sáu" }], phieu: Array.from({ length: so }, (_, i) => ({ ms: uid(400 + i), ten: ten(i), ma: `HS${100 + i}`, lop: "10A1", dong: [{ day_id: DAY, club_id: CLB, club: TEN_CLB[1], rank: 1, lines: [] }] })) } },
});
const lop = (so: number): BangGia => ({
  select: { term: [hk("OPEN"), hk("ARCHIVED", uid(9))] },
  rpc: { tien_do_lop: { term: { ...hk("OPEN"), closes_at: "2026-09-15T10:00:00Z" }, lop_duoc_gan: ["10A1"], lop: [{ lop: "10A1", tong: 45, da_nop: 12, nhap: 3 }], hoc_sinh: Array.from({ length: so }, (_, i) => ({ lop: "10A1", ten: ten(i), ma: `HS${100 + i}`, trang_thai: i % 4 === 0 ? "da_nop" : i % 4 === 1 ? "nhap" : "chua", luc: i % 4 < 2 ? "2026-09-05T03:00:00Z" : null })) } },
});

// ------------------------------------------------------------------ thông báo, hồ sơ, sự kiện
const tb = (soTin: number, soNhap: number, phase = "MONITORING"): BangGia => ({
  select: { term: [hk(phase)] },
  rpc: {
    thong_bao_clb_quan_ly: { term: hk(phase), org_id: "o", clb: { id: CLB, name: DAI, so_em: 32 }, thong_bao: Array.from({ length: soTin }, (_, i) => ({ id: uid(500 + i), tieu_de: `Đổi phòng buổi ${i + 1}`, noi_dung: "Buổi tới chuyển sang phòng A204.\nCác bạn mang theo đàn và đến sớm mười phút.", created_at: "2026-10-01T03:00:00Z", so_nhan: 32, da_xem: 20, cua_toi: true, xoa_duoc: true })) },
    nhap_thong_bao: Array.from({ length: soNhap }, (_, i) => ({ id: uid(600 + i), tieu_de: "Nhắc mang dụng cụ", noi_dung: "Thứ Sáu này nhớ mang đàn.", tac_gia: ten(i), created_at: "2026-10-02T03:00:00Z" })),
    clb_diem_danh: { term: hk(phase), clb: Array.from({ length: 12 }, (_, i) => ({ id: clb(i).id, name: clb(i).name, day_id: DAY, so_em: 30, so_buoi: 2, can_xem: 0 })) },
  },
});
const hoSo = (soGhi: number, admin = false): BangGia => ({
  rpc: { ho_so_clb: {
    clb: { id: CLB, name: DAI, term_id: KY }, la_admin: admin, them_duoc: true,
    ky: Array.from({ length: 4 }, (_, i) => ({ club_id: uid(700 + i), term_id: uid(800 + i), term_name: `Học kỳ ${(i % 2) + 1} năm ${2026 - (i >> 1)}-${2027 - (i >> 1)}`, phase: "ARCHIVED", name: i === 2 ? "Câu lạc bộ Khoa học" : DAI, buoi: "Thứ Sáu", type: "LIMITED", capacity: 30, so_em: 28 + i, so_buoi: 12, ti_le: 0.86, khao_sat: i === 0 ? { tra_loi: 20, diem_tb: 4.2, chon_lai: [15] } : null })),
    ghi_chu: Array.from({ length: soGhi }, (_, i) => ({ id: uid(900 + i), ky: `Học kỳ ${i + 1} năm 2025-2026`, viec_tot: "Chia nhóm theo trình độ, mỗi nhóm có một bạn hướng dẫn.", kho_khan: "Phòng chật khi đủ người.", goi_y: "Mượn thêm phòng A205.", tac_gia: ten(i), created_at: "2026-05-01T03:00:00Z", updated_at: "2026-05-01T03:00:00Z", cua_toi: true, duoc_sua: true })),
    ung_vien: [{ goc_id: uid(950), name: "Câu lạc bộ Khoa học", ky: "Học kỳ 2 năm 2024-2025" }],
  } },
});
const suKien = (i: number, trang_thai: string, ngay: string) => ({
  id: i === 0 ? SK : uid(1000 + i), club_id: CLB, club_name: i % 2 ? "Guitar" : DAI, ten: `Đêm nhạc gây quỹ lần ${i + 1}`, mo_ta: "Biểu diễn ở sân trường, mỗi bạn một tiết mục.", dia_diem: "Sân trường", ngay, so_phut: 90, so_cho: 50, chi_thanh_vien: false, trang_thai, ly_do: trang_thai === "tu_choi" ? "Trùng lịch thi" : "", tong_ket: "", so_dang_ky: 18, so_co_mat: 0,
});
const dsSk = (so: number, admin = false): BangGia => ({
  select: { term: [hk("MONITORING")] },
  rpc: { su_kien_quan_ly: { term: hk("MONITORING"), la_admin: admin, hom_nay: HOM_NAY, clb: [{ id: CLB, name: DAI }, { id: uid(101), name: "Guitar" }], su_kien: Array.from({ length: so }, (_, i) => suKien(i, ["de_xuat", "da_duyet", "tong_ket", "tu_choi", "huy"][i % 5], congNgay(i - 3))) } },
});
const ctSk = (trang_thai: string, ngay: number, admin = false, so = 32): BangGia => ({
  rpc: { su_kien_chi_tiet: { su_kien: suKien(0, trang_thai, congNgay(ngay)), term_id: KY, la_admin: admin, hom_nay: HOM_NAY, dang_ky: Array.from({ length: so }, (_, i) => ({ membership_id: uid(1100 + i), ten: ten(i), lop: "10A1", co_mat: i % 3 !== 0 })) } },
});

// ------------------------------------------------------------------ cảnh
type Sp = Record<string, string>;
type Trang = (p: { params: Promise<never>; searchParams: Promise<Sp> }) => Promise<ReactNode> | ReactNode;
const goi = (T: unknown, them: Record<string, string> = {}, sp: Sp = {}) => () => (T as Trang)({ params: Promise.resolve({ org: ORG, ...them }) as Promise<never>, searchParams: Promise.resolve(sp) });
const c = { club: CLB };
const a = { term: KY };
const ac = { term: KY, club: CLB };

export type Canh = { ten: string; dat: () => void; trang: () => Promise<ReactNode> | ReactNode };
const canh = (ten: string, b: BangGia, trang: Canh["trang"]): Canh => ({ ten, dat: dat(b), trang });

export const canhC: Canh[] = [
  canh("c_home_chay", home("MONITORING"), goi(TrangChu)),
  canh("c_home_thietlap", home("SETUP"), goi(TrangChu)),
  canh("c_home_nhucau", home("DEMAND_REVIEW"), goi(TrangChu)),
  canh("c_home_trong", { select: { club_staff: [], homeroom_class: [], term: [] } }, goi(TrangChu)),
  canh("c_dd_ds", dsDiemDanh(12), goi(DdDs)),
  canh("c_dd_ds_trong", { select: { term: [] } }, goi(DdDs)),
  canh("c_tt_ds", { select: { ...NV, club: [0, 3, 6, 9].map((i) => clb(i)), term: [hk("OPEN")], challenge: [thuThach("QUIZ"), { ...thuThach("MEDIA"), id: uid(6), club_id: clb(3).id }] } }, goi(TtDs)),
  canh("c_tt_soan", soan("QUIZ", 32), goi(TtSoan, c)),
  canh("c_tt_soan_thieu", soan("QUIZ", 3), goi(TtSoan, c)),
  canh("c_tt_soan_trong", soan("QUIZ", 0), goi(TtSoan, c)),
  canh("c_tt_soan_khoa", soan("QUIZ", 12, { sua: false }), goi(TtSoan, c)),
  canh("c_tt_media", soan("MEDIA", 2), goi(TtSoan, c)),
  canh("c_tt_tao", soan("QUIZ", 0, { co: false, phase: "SETUP" }), goi(TtSoan, c)),
  canh("c_tt_cham", hangDoi(14), goi(TtCham, c)),
  canh("c_tt_cham_trong", hangDoi(0), goi(TtCham, c)),
  canh("c_tt_kq", ketQua("QUIZ", 34), goi(TtKq, c)),
  canh("c_tt_kq_media", ketQua("MEDIA", 34), goi(TtKq, c)),
  canh("c_tt_xem", soan("QUIZ", 32), goi(TtXem, c)),
  canh("c_ds_clb", danhSach(36), goi(DanhSach)),
  canh("c_ds_lop", danhSach(36), goi(DanhSach, {}, { kieu: "lop" })),
  canh("c_ds_trong", { select: { term: [] } }, goi(DanhSach)),
  canh("c_a_ds", danhSach(36), goi(ADanhSach, a)),
  canh("c_phieu", phieu(30), goi(Phieu)),
  canh("c_a_phieu", phieu(30), goi(APhieu, a)),
  canh("c_lop", lop(45), goi(Lop)),
  canh("c_lop_trong", { select: { term: [] } }, goi(Lop)),
  canh("c_a_dd", dsDiemDanh(12), goi(ADd, a)),
  canh("c_tb_ds", tb(0, 0), goi(TbDs)),
  canh("c_a_tb_ds", tb(0, 0), goi(ATbDs, a)),
  canh("c_tb_clb", tb(12, 2), goi(TbClb, c)),
  canh("c_tb_clb_trong", tb(0, 0), goi(TbClb, c)),
  canh("c_a_tb_clb", tb(12, 2), goi(ATbClb, ac)),
  canh("c_hoso", hoSo(6), goi(HoSo, c)),
  canh("c_hoso_trong", hoSo(0), goi(HoSo, c)),
  canh("c_a_hoso", hoSo(6, true), goi(AHoSo, ac)),
  canh("c_sk_ds", dsSk(12), goi(SkDs)),
  canh("c_sk_trong", dsSk(0), goi(SkDs)),
  canh("c_a_sk_ds", dsSk(12, true), goi(ASkDs, a)),
  canh("c_sk_dexuat", ctSk("de_xuat", 7), goi(SkCt, { id: SK })),
  canh("c_a_sk_dexuat", ctSk("de_xuat", 7, true), goi(ASkCt, { term: KY, id: SK })),
  canh("c_sk_duyet", ctSk("da_duyet", 7), goi(SkCt, { id: SK })),
  canh("c_sk_homnay", ctSk("da_duyet", 0), goi(SkCt, { id: SK })),
  canh("c_a_sk_tongket", ctSk("tong_ket", -3, true), goi(ASkCt, { term: KY, id: SK })),
];
