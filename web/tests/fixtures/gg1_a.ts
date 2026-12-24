/** GG1 (nhóm A): dữ liệu MÔ PHỎNG cho các trang quản trị, dùng chung giữa cảnh soi và test. */
import type { GiaiDoan } from "../../src/lib/hoc_ky/giai_doan";
import type { BangGia } from "../../scripts/soi/gia";

export const KY = "00000000-0000-4000-8000-000000000002";
export const DAI = "Câu lạc bộ Nghiên cứu khoa học và Ứng dụng công nghệ thông tin trong đời sống học đường";
const TEN_CLB = ["Guitar", "Robot", "Cờ vua", "Đọc sách", DAI, "Bóng rổ", "Nhiếp ảnh", "Tranh biện tiếng Anh", "Mỹ thuật", "Cầu lông", "Kịch", "Làm vườn", "Khiêu vũ", "Toán tư duy"];
const GV = ["Nguyễn Thị Minh Khuê", "Trần Văn Bình", "Lê Hoàng Chi", "Phạm Quốc Dũng", "Vũ Gia Bảo", "Đỗ Thu Hà"];
const LOAI = ["SELECTIVE", "LIMITED", "FREE"] as const;

export type Kieu = {
  phase?: GiaiDoan; rong?: boolean; soClb?: number; soLan?: number; chon?: boolean; thieu?: number; moKhoa?: boolean; soLop?: number; soHocKy?: number;
};

export function bangGiaA(k: Kieu = {}): BangGia {
  const phase = k.phase ?? "OPEN";
  const rong = k.rong ?? false;
  const buoi = rong ? [] : [{ id: "d1", term_id: KY, label: "Thứ Ba", weekday: 2 }, { id: "d2", term_id: KY, label: "Thứ Năm", weekday: 4 }];
  const clb = rong ? [] : TEN_CLB.slice(0, k.soClb ?? 14).map((name, i) => ({
    id: `c${i}`, term_id: KY, day_id: i % 2 ? "d2" : "d1", name, description: "", type: LOAI[i % 3], capacity: i % 3 === 2 ? null : 20 + i,
    room_capacity: null, min_members: null, max_groups: null, approved: i % 6 !== 3 && i !== 0, setup_answers: {},
  }));
  const uid = (i: number) => `u${i}`;
  const lop = rong ? [] : Array.from({ length: k.soLop ?? 18 }, (_, i) => ({ lop: `${10 + (i % 3)}A${1 + Math.floor(i / 3)}`, da_nop: (i * 7) % 36, nhap: i % 4, chua_bat_dau: 36 - ((i * 7) % 36) - (i % 4), tong: 36 }));
  const TRANG_THAI: GiaiDoan[] = ["ARCHIVED", "ARCHIVED", "ARCHIVED", "ARCHIVED"];
  const hocKy = rong ? [] : [{ id: KY, name: "Học kỳ 1 năm 2026-2027", phase }, ...TRANG_THAI.slice(0, (k.soHocKy ?? 4) - 1).map((p, i) => ({ id: `t${i}`, name: `Học kỳ ${(i % 2) + 1} năm ${2024 - i}-${2025 - i}`, phase: p }))]
    .map((h) => ({ ...h, org_id: "o", opens_at: null, closes_at: null, copied_from: null }));
  const stats = (i: number) => ({ so_dong: 824, nv1: 610 - i * 9, nv2_3: 150 + i * 4, tu_do_thay: 40 + i, chua_xep: i === 0 ? 3 : 0 });
  const runs = rong ? [] : Array.from({ length: k.soLan ?? 3 }, (_, i) => ({
    id: `r${i}`, seed: 41, input_hash: i === 2 ? "b".repeat(64) : "a".repeat(64), result_hash: "c".repeat(64), stats: stats(i),
    created_at: `2026-12-2${3 - (i % 3)}T0${3 + i}:15:00Z`, chosen_at: k.chon && i === 1 ? "2026-12-23T08:00:00Z" : null,
  }));
  return {
    select: {
      organization: [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }],
      term: (q: string) => (q.startsWith("id=") ? [{ id: KY, org_id: "o", name: "Học kỳ 1 năm 2026-2027", phase, opens_at: null, closes_at: null, copied_from: null }] : hocKy),
      roster_entry: rong ? [] : [{ id: "r" }],
      invite: rong ? [] : [{ id: "i" }],
      mo_khoa_khan: k.moKhoa ? [1, 2, 3].map((n) => ({ id: `m${n}`, org_id: "o", ly_do: "Trường nhờ khôi phục danh sách học sinh nhập nhầm trước khi mở cổng", mo_luc: `2026-11-0${n}T02:00:00Z`, het_luc: `2026-11-0${n}T06:00:00Z`, dong_luc: null })) : [],
      session_day: buoi,
      club: clb,
      reserve_group: rong ? [] : [{ id: "g1", term_id: KY, name: "Học sinh khối 12", club_id: "c1" }, { id: "g2", term_id: KY, name: "Ưu tiên chính sách", club_id: null }],
      reserve_member: rong ? [] : Array.from({ length: 34 }, (_, i) => ({ group_id: i < 30 ? "g1" : "g2", membership_id: `h${i}` })),
      membership: (q: string) => (rong ? [] : q.includes("club_staff") ? GV.map((_, i) => ({ user_id: uid(i) })) : Array.from({ length: 824 }, (_, i) => ({ id: `h${i}`, student_code: `HS${1000 + i}`, status: "active" }))),
      club_staff: clb.flatMap((c, i) => (i % 5 === 4 ? [] : i % 4 === 0 ? [{ club_id: c.id, user_id: uid(i % 6) }, { club_id: c.id, user_id: uid((i + 1) % 6) }] : [{ club_id: c.id, user_id: uid(i % 6) }])),
      profile: GV.map((full_name, i) => ({ user_id: uid(i), full_name })),
      term_xem_truoc: [{ bat: false }],
      club_gioi_thieu: clb.slice(0, 9).map((c) => ({ club_id: c.id, buoi_thuong_lam: "a", can_chuan_bi: "b", nguoi_phu_trach: "c" })),
      allocation_run: runs,
      term_lottery: runs.length ? [{ seed: 41 }] : [],
      allocation_result: (q: string) => clb.flatMap((c, i) => Array.from({ length: q.includes("r0") ? 12 + i : 11 + i }, (_, j) => ({ membership_id: `h${i}_${j}`, day_id: c.day_id, club_id: c.id }))),
      result_feedback: [],
    },
    rpc: {
      kiem_tra_chuyen: k.thieu
        ? { __loi: "chua_co_clb" }
        : { phase, warnings: [] },
      tien_do_dang_ky: { lop },
      nhu_cau_clb: clb.filter((c) => c.capacity !== null).map((c, i) => ({ club_id: c.id, nv1: i % 3 === 0 ? (c.capacity ?? 0) + 14 : 9, chon: 40 })),
      lich_hoc_ky: { tu: "2026-09-07", den: "2027-01-15", buoi: buoi.map((b, i) => ({ day_id: b.id, label: b.label, thu: i ? 4 : 2, bat_dau: "16:00", ket_thuc: "17:30" })) },
      thong_ke_phan_hoi: { tra_loi: 410, co_ket_qua: 824, toi_thieu: 5, phan_bo: rong ? null : { hai_long: [260, 100, 50], hieu: [300, 80, 30], cong_bang: [280, 90, 40] } },
      thong_ke_khao_sat: rong ? { trang_thai: "chua_cong_bo" } : {
        trang_thai: "ok", tra_loi: 380, co_cho: 820, toi_thieu: 5,
        tong: { diem_tb: 4.1, phan_bo: [10, 20, 60, 160, 130], chon_lai: [300, 80], co_nhan_xet: 45 },
        clb: clb.slice(0, 12).map((c) => ({ club_id: c.id, ten: c.name, tra_loi: 24, diem_tb: 4.2, chon_lai: [19, 5] })), clb_an: 2,
      },
    },
  };
}
