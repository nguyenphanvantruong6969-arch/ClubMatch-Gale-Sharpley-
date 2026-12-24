/**
 * Cảnh soi trang điểm danh một câu lạc bộ (dữ liệu MÔ PHỎNG). Mẫu cho các tệp cảnh khác:
 *   1. `datRest({ select, rpc })` (hoặc một Rest có sẵn) cho dữ liệu; tên nào thiếu sẽ được in ra.
 *   2. `ve("<tên>", () => Trang({ params, searchParams }), { lang, mo })` dựng ra <tên>_<lang>.html.
 */
import { expect, it } from "vitest";
import { bayGioVN } from "../../src/lib/hoc_sinh/trang_chu";
import { DAI } from "../../tests/fixtures/th1";
import TrangQt from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/diem-danh/[club]/page";
import TrangGv from "../../src/app/[locale]/t/[org]/diem-danh/[club]/page";
import { datRest, ve } from "./khung";

const congNgay = (n: number) => bayGioVN(new Date(Date.now() + n * 86_400_000)).ngay;
const HOM_NAY = congNgay(0);
/** Thứ (1 = thứ Hai) của hôm nay: câu lạc bộ sinh hoạt đúng hôm nay để cảnh ngày nào chạy cũng như nhau. */
const THU = ((new Date(`${HOM_NAY}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
const CLB = "00000000-0000-4000-8000-000000000001";
const KY = "00000000-0000-4000-8000-000000000002";
const HO = ["Nguyễn An", "Trần Bình", "Lê Chi", "Phạm Dũng", "Hoàng Thị Minh Khuê", "Vũ Gia Bảo"];

type Canh = { ten?: string; so?: number; soBuoi?: number; nghi?: { ngay: string; ly_do: string }[]; keHoach?: string };
function dat(k: Canh) {
  const hs = Array.from({ length: k.so ?? 4 }, (_, i) => ({ membership_id: `m${i}`, ten: HO[i % HO.length] + (i >= HO.length ? ` ${i}` : ""), ma: `HS${100 + i}`, lop: "10A1", vang_gan_day: i === 1 ? 2 : 0 }));
  const ten = k.ten ?? "Guitar";
  datRest({
    select: { organization: [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }] },
    rpc: {
      diem_danh_clb: {
        term: { id: KY, name: "Học kỳ 1 năm 2026-2027", phase: "MONITORING" }, clb: { id: CLB, name: ten, day_id: "d1", buoi: "Thứ Sáu" }, hom_nay: HOM_NAY, hoc_sinh: hs,
        buoi_gan_day: Array.from({ length: k.soBuoi ?? 2 }, (_, j) => congNgay(-7 * (j + 1))).map((ngay) => ({ id: ngay, ngay, diem: Object.fromEntries(hs.map((h, i) => [h.membership_id, i === 1 ? "vang" : i === 2 ? "vang_phep" : "co_mat"])) })),
      },
      nhat_ky_buoi: {
        hom_nay: HOM_NAY, nghi: k.nghi ?? [], so_nhan: hs.length, lich: { tu: congNgay(-60), den: congNgay(120), thu: THU, ket_thuc: "17:00" },
        buoi: [...(k.keHoach ? [{ ngay: k.keHoach, noi_dung: "Tập bài mới", dia_diem: "Phòng A204", so_phut: 90 }] : []), { ngay: congNgay(-7), noi_dung: "Ôn hợp âm", dia_diem: "Phòng nhạc", so_phut: 60 }],
      },
      ban_can_su: { ban: [], buoi_ho: [] },
      ho_so_tham_gia_clb: { term: { id: KY, name: "", phase: "MONITORING" }, clb: { id: CLB, name: ten }, hoc_sinh: [] },
    },
  });
}

it("dựng các cảnh điểm danh", async () => {
  const gv = (ngay: string) => async () => TrangGv({ params: Promise.resolve({ locale: "vi", org: "thpt-mau", club: CLB }), searchParams: Promise.resolve({ ngay }) });
  const canh: [string, Canh, string, string[]?][] = [
    ["dd_hom_nay", {}, HOM_NAY],
    ["dd_30_em", { so: 30, soBuoi: 6 }, HOM_NAY],
    ["dd_6_buoi_mo_lich_su", { so: 30, soBuoi: 6 }, HOM_NAY, ["Điểm danh gần đây"]],
    ["dd_mo_bao_nghi", {}, HOM_NAY, ["Báo nghỉ"]],
    ["dd_ngay_toi", { keHoach: congNgay(7) }, congNgay(7)],
    ["dd_da_nghi", { nghi: [{ ngay: congNgay(7), ly_do: "Nhà trường tổ chức thi giữa học kỳ" }] }, congNgay(7)],
    ["dd_ten_dai", { ten: DAI }, HOM_NAY],
  ];
  for (const [ten, k, ngay, mo] of canh) {
    dat(k);
    expect(await ve(ten, gv(ngay), { mo })).toContain("Học kỳ 1");
  }
  dat({});
  await ve("dd_quan_tri", () => TrangQt({ params: Promise.resolve({ locale: "vi", org: "thpt-mau", term: KY, club: CLB }), searchParams: Promise.resolve({}) }));
});
