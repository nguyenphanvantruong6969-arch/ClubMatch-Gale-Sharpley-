/** NC1: cảnh soi ngày nghỉ chung (dữ liệu MÔ PHỎNG): trang lịch của quản trị, điểm danh, trang học sinh và giáo viên. */
import { expect, it } from "vitest";
import { bayGioVN } from "../../src/lib/hoc_sinh/trang_chu";
import type { NgayNghi } from "../../src/lib/lich/ngay_nghi";
import TrangLich from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/lich/page";
import TrangDd from "../../src/app/[locale]/t/[org]/diem-danh/[club]/page";
import TrangHs from "../../src/app/[locale]/s/[org]/page";
import TrangGv from "../../src/app/[locale]/t/[org]/page";
import { restGia } from "../../tests/fixtures/th1";
import TrangThongBao from "../../src/app/[locale]/notifications/page";
import { datRest, ve } from "./khung";

const congNgay = (n: number) => bayGioVN(new Date(Date.now() + n * 86_400_000)).ngay;
const HOM_NAY = congNgay(0);
const THU = ((new Date(`${HOM_NAY}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
const KY = "00000000-0000-4000-8000-000000000002";
const CLB = "00000000-0000-4000-8000-000000000001";
/** Lần thứ `thu` (1 = thứ Hai) đầu tiên từ sau hôm nay, cộng `them` ngày. */
const ngayThu = (thu: number, them: number) => congNgay(1 + (((thu - 1 - ((new Date(`${congNgay(1)}T00:00:00Z`).getUTCDay() + 6) % 7)) + 7) % 7) + them);
const DAI = "Nghỉ Tết Nguyên đán và kỳ ôn thi giữa học kỳ hai theo kế hoạch của Sở Giáo dục và Đào tạo dành cho toàn trường";
const dot = (i: number, them: Partial<NgayNghi> = {}): NgayNghi => ({
  id: `00000000-0000-4000-8000-00000000010${i}`, ten: `Đợt nghỉ ${i}`, tu: congNgay(7 * i), den: congNgay(7 * i + 4),
  da_bao: false, so_buoi: 12, so_nguoi: 436, so_da_bao: 0, ...them,
});
const TET = dot(1, { ten: "Tết Nguyên đán", den: congNgay(20), so_buoi: 40, so_nguoi: 812 });

function dat(ds: NgayNghi[] | undefined, pha = "MONITORING", coLich = true) {
  datRest({
    select: { organization: [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }],
      term: [{ id: KY, org_id: "o", name: "Học kỳ 1 năm 2026-2027", phase: pha }] },
    rpc: {
      lich_hoc_ky: {
        tu: coLich ? congNgay(-90) : null, den: coLich ? congNgay(120) : null,
        buoi: ["Thứ Hai", "Thứ Sáu"].map((label, i) => ({ day_id: `d${i}`, label, weekday: i + 1, thu: coLich ? i * 4 + 1 : null, bat_dau: coLich ? "15:30" : null, ket_thuc: coLich ? "17:00" : null })),
        ...(ds && { hom_nay: HOM_NAY, giai_doan: pha, ngay_nghi: ds }),
      },
    },
  });
}

it("dựng các cảnh ngày nghỉ chung", async () => {
  const lich = (moi = "") => async () => TrangLich({ params: Promise.resolve({ org: "thpt-mau", term: KY }), searchParams: Promise.resolve(moi ? { ok: "daThemNgayNghi", moi, muc: "nghi" } : {}) });
  const tam = [
    TET, dot(5), dot(7, { da_bao: true, so_da_bao: 436 }), dot(9, { ten: DAI }),
    dot(0, { ten: "Thi giữa kỳ", tu: congNgay(-3), den: congNgay(2), da_bao: true, so_da_bao: 500 }),
    dot(2, { ten: "Đại hội thể thao", tu: congNgay(30), den: congNgay(30), so_buoi: 2, so_nguoi: 60 }),
    dot(3, { ten: "Nghỉ lễ", tu: congNgay(-30), den: congNgay(-29), da_bao: true, so_da_bao: 436 }),
    dot(4, { ten: "Khai giảng", tu: congNgay(-60), den: congNgay(-60) }),
  ];
  const canh: [string, NgayNghi[] | undefined, string?, boolean?, string?, string[]?][] = [
    ["nn_trong", []], ["nn_mot_moi_them", [TET], "MONITORING", true, TET.id], ["nn_tam", tam, "MONITORING", true, "", ["Đợt nghỉ đã qua"]],
    ["nn_ten_dai", [dot(1, { ten: DAI })]], ["nn_chua_lich", [dot(1, { so_buoi: 0 })], "PUBLISHED", false], ["nn_truoc_cong_bo", [TET], "OPEN"],
    ["nn_thieu_migration", undefined],
  ];
  for (const [ten, ds, pha, coLich, moi, mo] of canh) {
    dat(ds, pha, coLich);
    const html = await ve(ten, lich(moi), { mo });
    expect(html).toContain("portal");
    expect(html.includes('id="ngay-nghi"')).toBe(ds !== undefined);
  }

  const hs = ["Nguyễn An", "Trần Bình"].map((ten, i) => ({ membership_id: `m${i}`, ten, ma: `HS${100 + i}`, lop: "10A1", vang_gan_day: 0 }));
  datRest({
    select: { organization: [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }] },
    rpc: {
      diem_danh_clb: { term: { id: KY, name: "HK1", phase: "MONITORING" }, clb: { id: CLB, name: "Guitar", day_id: "d1", buoi: "Thứ Sáu" }, hom_nay: HOM_NAY, hoc_sinh: hs, buoi_gan_day: [] },
      nhat_ky_buoi: {
        hom_nay: HOM_NAY, so_nhan: 2, lich: { tu: congNgay(-60), den: congNgay(120), thu: THU, ket_thuc: "17:00" },
        nghi: Array.from({ length: 14 }, (_, i) => ({ ngay: congNgay(i), ly_do: "Tết Nguyên đán", chung: true })),
        buoi: [{ ngay: congNgay(-7), noi_dung: "Ôn hợp âm", dia_diem: "Phòng nhạc", so_phut: 60 }],
      },
      ban_can_su: { ban: [], buoi_ho: [] },
      ho_so_tham_gia_clb: { term: { id: KY, name: "", phase: "MONITORING" }, clb: { id: CLB, name: "Guitar" }, hoc_sinh: [] },
    },
  });
  const dd = await ve("nn_diem_danh", async () => TrangDd({ params: Promise.resolve({ org: "thpt-mau", club: CLB }), searchParams: Promise.resolve({ ngay: HOM_NAY }) }));
  expect(dd).not.toContain("<table");

  const tin = (kind: string, vai: string, tu: string, den: string, i: number) => ({
    id: `00000000-0000-4000-8000-00000000020${i}`, kind, payload: { ten: "Tết Nguyên đán", tu, den, vai }, read_at: null,
    created_at: new Date().toISOString(), term_name: "HK1", org_slug: "thpt-mau", org_name: "Trường THPT Mẫu",
  });
  datRest({ rpc: { thong_bao_cua_toi: { chua_doc: 3, muc: [tin("ngay_nghi", "hoc_sinh", congNgay(7), congNgay(20), 1), tin("ngay_nghi", "giao_vien", congNgay(3), congNgay(3), 2), tin("ngay_nghi_huy", "hoc_sinh", congNgay(7), congNgay(20), 3)] } } });
  await ve("nn_thong_bao", async () => TrangThongBao({ searchParams: Promise.resolve({}) }));

  // Trang học sinh và giáo viên: kỳ nghỉ hai tuần.
  const hai = [0, 7].map((n) => ({ ngay: ngayThu(5, n), ly_do: "Tết Nguyên đán", chung: true }));
  datRest(restGia({ phase: "PUBLISHED", nghi: { c1: hai }, lich: { tu: congNgay(-90), den: congNgay(120) } }));
  for (const lang of ["vi", "en"] as const) await ve("nn_hoc_sinh", async () => TrangHs({ params: Promise.resolve({ org: "thpt-mau" }) }), { lang });
  datRest({
    select: {
      organization: [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }],
      club_staff: [{ club_id: CLB }], homeroom_class: [],
      term: [{ id: KY, org_id: "o", name: "Học kỳ 1 năm 2026-2027", phase: "MONITORING", opens_at: null, closes_at: null, copied_from: null }],
      club: [{ id: CLB, term_id: KY, day_id: "d1", name: "Guitar", description: "", type: "LIMITED", capacity: 20, room_capacity: null, min_members: 0, max_groups: 0, approved: true, setup_answers: {} }],
      session_day: [{ id: "d1", label: "Thứ Sáu" }], club_gioi_thieu: [],
    },
    rpc: {
      clb_diem_danh: { term: { id: KY }, clb: [{ id: CLB, so_em: 18, so_buoi: 6, buoi_cuoi: congNgay(-7) }] },
      lich_cua_toi: { term: { id: KY, name: "" }, org: { name: "", slug: "" }, tu: congNgay(-90), den: congNgay(120),
        muc: [{ day_id: "d1", label: "Thứ Sáu", thu: 5, bat_dau: "15:30", ket_thuc: "17:00", club_id: CLB, club_name: "Guitar", vai: "giao_vien", nghi: hai }] },
    },
  });
  await ve("nn_giao_vien", async () => TrangGv({ params: Promise.resolve({ org: "thpt-mau" }), searchParams: Promise.resolve({}) }));
});
