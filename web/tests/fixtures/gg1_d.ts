/** GG1 nhóm D: dữ liệu MÔ PHỎNG đầy (12+ câu lạc bộ, tên dài, mọi phần của trang) cho cảnh soi và test. */
import { goiYChuDe } from "../../src/lib/xem_truoc/chu_de";
import { DAI } from "./th1";

export { DAI };
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const KY = uid(900);
export const ORG = { id: uid(901), name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" };
export const TEN = [DAI, "Guitar", "Bóng rổ", "Tiếng Anh giao tiếp", "Cờ vua", "Nhiếp ảnh", "Tranh biện", "Robotics", "Bóng đá", "Làm phim", "Văn học", "Tình nguyện", "Cầu lông", "Múa hiện đại"];
export const CLB = TEN.map((name, i) => ({
  id: uid(i + 1), day_id: i < 10 ? "d1" : "d2", name,
  type: (i % 5 === 4 ? "FREE" : i % 3 === 1 ? "SELECTIVE" : "LIMITED") as "FREE" | "SELECTIVE" | "LIMITED",
  description: i % 4 === 3 ? "" : "Sinh hoạt hằng tuần, tập theo nhóm nhỏ, có biểu diễn cuối kỳ. Người mới được kèm từ đầu và không cần dụng cụ riêng trong tháng đầu tiên.",
  room_capacity: 30,
}));
export const NGAY = [{ id: "d1", label: "Thứ Sáu" }, { id: "d2", label: "Thứ Hai" }];
const c = (i: number) => CLB[i].id;
const TEN_THEO = Object.fromEntries(CLB.map((x) => [x.id, { name: x.name, type: x.type }]));
const mai = () => new Date(Date.now() + 2 * 86_400_000).toISOString();

const DONG = [
  { day_id: "d1", day_label: "Thứ Sáu", club_id: c(3), rank: 3, lottery_no: 412, reason: "", lines: [
    { club_id: c(0), rank: 1, outcome: "REJECTED", reason: "LOTTERY", waitlist_pos: 2, n_hoa: 5, k_cho: 2 },
    { club_id: c(1), rank: 2, outcome: "REJECTED", reason: "MEDAL", waitlist_pos: 4 },
    { club_id: c(3), rank: 3, outcome: "ACCEPTED", reason: "OK" },
  ] },
  { day_id: "d2", day_label: "Thứ Hai", club_id: null, rank: null, lottery_no: 412, reason: "", lines: [
    { club_id: c(10), rank: 1, outcome: "REJECTED", reason: "RESERVE", waitlist_pos: 1 },
    { club_id: c(11), rank: 2, outcome: "REJECTED", reason: "BELOW_PASS", cut_score: 60 },
  ] },
];

export function ketQuaCongBo(phase = "APPEAL") {
  return DONG.map((d) => ({ ...d, term_id: KY, term_name: "Học kỳ 1 năm 2026-2027", term_created_at: "2026-09-01", clb: TEN_THEO, published_at: "2026-09-10", term: { phase } }));
}

export type CanhKq = { phase?: string; trong?: boolean; vong2?: boolean; khongLoiMoi?: boolean };

/** Bảng giả cho trang kết quả. */
export function bangKetQua(k: CanhKq = {}) {
  const phase = k.phase ?? "APPEAL";
  return {
    select: {
      organization: [ORG],
      ket_qua_cong_bo: k.trong ? [] : ketQuaCongBo(phase),
      result_feedback: [{ hai_long: 2, hieu: null, cong_bang: null }],
      seat_offer: k.khongLoiMoi ? [] : [{ id: uid(700), club_id: c(1), day_id: "d1", rank: 2, trang_thai: "cho", het_luc: mai(), created_at: "2026-09-11" }],
      attendance_session: [-7, -14, -21, -28].map((n, i) => ({ id: `s${i}`, ngay: new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10) })),
      attendance_mark: [0, 1, 2, 3].map((i) => ({ session_id: `s${i}`, club_id: c(3), trang_thai: i < 2 ? "vang" : "co_mat" })),
      placement_change: [{ id: 1, day_id: "d2", club_id: c(12), ly_do: "admin_doi", at: "2026-09-12T03:00:00Z" }],
      term: [{ id: KY, phase: phase, phase_changed_at: new Date(Date.now() - 3600_000).toISOString() }],
      appeal: [{ id: uid(701), day_id: "d1", loai: "huy_chuong_sai", noi_dung: "Em đặt huy chương Vàng cho Guitar nhưng phiếu ghi Bạc.", trang_thai: "dang_xem", tra_loi: null, created_at: "2026-09-11" }],
    },
    rpc: {
      viec_ban_can_su: [{ club_id: c(3), club_name: CLB[3].name }],
      thong_bao_clb_cua_toi: [
        { id: uid(800), club_id: c(3), club_name: CLB[3].name, tieu_de: "Buổi đầu tiên ở phòng A204", noi_dung: "Nhớ mang theo vở ghi chép và đến trước 15 phút.", created_at: "2026-09-12T02:00:00Z", da_xem: false },
        { id: uid(801), club_id: c(3), club_name: CLB[3].name, tieu_de: "Đổi giờ sinh hoạt", noi_dung: "Từ tuần sau sinh hoạt lúc 15:45.", created_at: "2026-09-11T02:00:00Z", da_xem: true },
      ],
      da_xem_thong_bao_clb: { da_xem: 1 },
      vong2_cua_toi: k.vong2 ? { trang_thai: "mo", het_han: null, toi_da: 5, dang_mo: true, ngay: [{ day_id: "d2", label: "Thứ Hai", clb: [], da_chon: [] }] } : null,
      vong2_ket_qua_cua_toi: [],
    },
  };
}

const ngayToi = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

export const PHU_HUYNH_EM = {
  ma: [1, 2].map((i) => ({ id: uid(300 + i), ma: `ABCDEFG${i + 1}`, het_han: ngayToi(6) })),
  phu_huynh: [{ user_id: uid(310), ten: "Nguyễn Thị Hoàng Minh Khuê", email: "phuhuynh@vidu.vn", tu: "2026-09-01" }, { user_id: uid(311), ten: "Trần Văn Bình", email: "binh@vidu.vn", tu: "2026-09-02" }],
};
export const HO_SO = {
  ho_ten: "Hoàng Thị Minh Khuê",
  xac_nhan: [0, 1, 2].map((i) => ({ id: uid(320 + i), club_name: TEN[i], term_name: "Học kỳ 2 năm 2025-2026", so_buoi_co_mat: 14, so_buoi_tong: 15, so_phut: 1260, vai_tro: "thanh_vien", so_buoi_co_gio: 12, tu: "2026-01-10", den: "2026-05-20", nguoi_xac_nhan: "Cô Lê Thu Hà", xac_nhan_luc: "2026-05-25", ho_ten: "" })),
  chua_xac_nhan: [3, 4].map((i) => ({ club_name: TEN[i], term_name: "Học kỳ 1 năm 2026-2027", so_buoi_co_mat: 4, so_buoi_tong: 5, so_phut: 360, vai_tro: "thanh_vien" })),
};
export const SU_KIEN = {
  sap_toi: Array.from({ length: 6 }, (_, i) => ({ id: uid(330 + i), club_id: c(i), club_name: TEN[i], ten: i === 0 ? "Ngày hội khoa học liên trường và triển lãm sản phẩm của học sinh" : `Giao lưu ${TEN[i]}`, mo_ta: "Mang theo đồng phục câu lạc bộ. Tập trung ở cổng trường lúc 7:30.", dia_diem: "Nhà thi đấu", ngay: ngayToi(7 + i), so_phut: 120, so_cho: i % 2 ? 30 : null, chi_thanh_vien: false, trang_thai: "da_duyet", so_dang_ky: i === 1 ? 30 : 12, da_dang_ky: i === 2 })),
  da_tham_gia: [0, 1, 2].map((i) => ({ id: uid(340 + i), ten: `Sự kiện cuối kỳ ${i + 1}`, club_name: TEN[i], ngay: ngayToi(-30 - i), so_phut: 90 })),
};
export const VONG2 = { trang_thai: "mo", het_han: `${ngayToi(3)}T17:00:00Z`, toi_da: 5, dang_mo: true, ngay: NGAY.map((n) => ({ day_id: n.id, label: n.label, clb: CLB.filter((x) => x.day_id === n.id), da_chon: [] as string[] })) };
export const DOI_CLB = { ...VONG2, toi_da: null, ngay: [{ day_id: "d1", label: "Thứ Sáu", clb: CLB.slice(1, 5), da_chon: [], clb_hien_tai: { id: c(3), name: TEN[3] } }] };
export const KHAO_SAT = { trang_thai: "dang_mo", mo: "2026-09-20", dong: ngayToi(8), clb: [{ club_id: c(3), ten: TEN[3], da_tra_loi: false, hai_long: null, chon_lai: null, nhan_xet: null }, { club_id: c(0), ten: DAI, da_tra_loi: true, hai_long: 4, chon_lai: true, nhan_xet: "Vui." }] };
export const BAN = {
  clb: { id: c(3), name: TEN[3] }, term_name: "Học kỳ 1 năm 2026-2027", hom_nay: ngayToi(0), ngay: ngayToi(0), gv_da_ghi: false,
  hoc_sinh: Array.from({ length: 30 }, (_, i) => ({ membership_id: `m${i}`, ten: i === 0 ? "Hoàng Thị Minh Khuê Phương Anh" : `Nguyễn Văn An ${i}`, lop: "10A1", trang_thai: null })),
  nhap: [{ id: uid(350), tieu_de: "Nhắc mang đàn", noi_dung: "Buổi tới nhớ mang đàn." }],
};
export const THONG_BAO = {
  chua_doc: 4,
  muc: ["ket_qua_cong_bo", "vong_2_mo", "khao_sat_tuan3", "su_kien_moi", "bien_nhan_nop", "nhac_han_48h", "moi_vao_clb", "thong_bao_clb", "khieu_nai_tra_loi", "phu_huynh_lien_ket", "ban_can_su", "doi_cho_tay"].map((kind, i) => ({
    id: uid(360 + i), kind, payload: {}, read_at: i < 4 ? null : "2026-09-10T00:00:00Z", created_at: `2026-09-${String(20 - i).padStart(2, "0")}T02:00:00Z`, term_name: "Học kỳ 1", org_slug: ORG.slug, org_name: ORG.name,
  })),
};
export const CON = ["Hoàng Thị Minh Khuê", "Hoàng Gia Bảo"].map((ten, k) => ({
  student_user_id: uid(370 + k), ten, lop: "10A1", org: { name: ORG.name, slug: ORG.slug },
  hoc_ky: { id: KY, name: "Học kỳ 1 năm 2026-2027", phase: "MONITORING", buoi: [{ label: "Thứ Hai", club_name: k ? null : TEN[10], rank: 2, co_mat: 6, vang: 1, vang_phep: 0 }, { label: "Thứ Sáu", club_name: DAI, rank: null, co_mat: 7, vang: 0, vang_phep: 1 }] },
}));
export const XEM_TRUOC = {
  term: { id: KY, name: "Học kỳ 1 năm 2026-2027", phase: "PRECHECK" }, bat: true,
  buoi: NGAY.map((n) => ({ ...n, weekday: 5 })),
  clb: CLB.map((x) => ({ ...x, buoi_thuong_lam: "Tập theo nhóm.", can_chuan_bi: "Vở ghi.", nguoi_phu_trach: "Cô Hà", capacity: 30, quan_tam: false, chu_de: goiYChuDe(x.name) })),
};
export const THU_THACH = [0, 1, 2].map((i) => ({ id: uid(380 + i), club_id: c([1, 4, 7][i]), kind: "QUIZ", title: "Bài thử", duration_sec: 600, per_question_sec: 30, opens_at: "2026-09-01T00:00:00Z", closes_at: `${ngayToi(2 + i)}T10:00:00Z`, first_session_check: i === 0 }));
