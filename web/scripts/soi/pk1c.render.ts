/** PK1 lô 3: cảnh soi trang bước xác nhận thứ hai của trường và ô nhập mã đăng ký (dữ liệu MÔ PHỎNG). */
import { it, vi } from "vitest";
import { datRest, ve } from "./khung";

const cb = vi.hoisted(() => ({ truong: null as unknown, tt: null as unknown }));
vi.mock("@/lib/passkey/cau_hinh", () => ({ passkeyBat: () => true }));
vi.mock("@/lib/passkey/phien", () => ({ nguCanhPasskey: async () => ({}), nguCanhXacNhan: async () => ({}) }));
vi.mock("@/lib/passkey/xu_ly", () => ({ docTruong: async () => cb.truong, docTrangThai: async () => cb.tt }));
vi.mock("@/lib/auth/phien", () => ({ layToken: async () => "t", layPhien: async () => ({ rest: (await import("./gia")).kho().rest, uid: "u", token: "t" }) }));

const HO = ["Nguyễn Thị Minh An", "Trần Quốc Bình", "Lê Chi", "Đặng Nguyễn Phương Thảo Quỳnh Anh", "Phạm Dũng", "Vũ Gia Bảo"];
const nguoi = HO.map((ten, i) => ({
  id: `00000000-0000-4000-8000-00000000000${i}`, ten, email: `canbo.ten.dai.${i}@thpt-mau.edu.vn`, quan_tri: i < 2, toi: i === 0,
  so_khoa: [2, 1, 0, 0, 1, 0][i], ma_het_luc: i === 3 ? "2027-01-02T08:30:00Z" : null,
}));
const trang = async () => (await import("../../src/app/[locale]/a/[org]/passkey/page")).default({ params: Promise.resolve({ org: "thpt-mau" }) });

it("trang của quản trị", async () => {
  datRest({ select: { organization: [{ id: "00000000-0000-4000-8000-0000000000ff", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }] } });
  cb.truong = { ok: true, errors: [], data: { bat: true, pham_vi: "quan_tri", nguoi } };
  await ve("pk_truong", trang);
  cb.truong = { ok: false, data: null, errors: [{ code: "pk_can_xac_nhan", params: {} }] };
  await ve("pk_can_xac_nhan", trang);
});

it("nhập mã đăng ký", async () => {
  const xem = async () => (await import("../../src/app/[locale]/confirm/page")).default({ searchParams: Promise.resolve({}) });
  for (const [ten, da_nhap_ma] of [["pk_nhap_ma", false], ["pk_khoa_dau", true]] as const) {
    cb.tt = { ok: true, errors: [], data: { can_bo: true, bat_buoc: true, da_xac_nhan: false, da_nhap_ma, so_ma_con: 0, khoa: [] } };
    await ve(ten, xem);
  }
});

it("passkey của chính mình", async () => {
  const xem = async () => (await import("../../src/app/[locale]/passkeys/page")).default();
  const khoa = [["Điện thoại", "dong_bo", "2026-12-28T02:00:00Z"], ["Khoá bảo mật ở phòng làm việc của ban giám hiệu", "thiet_bi", null]]
    .map(([ten, loai, dung_luc], i) => ({ id: `k${i}`, ten, loai, tao_luc: "2026-12-05T02:00:00Z", dung_luc }));
  for (const [ten, da_xac_nhan, ds] of [["pk_khoa", true, khoa], ["pk_khoa_can_xac_nhan", false, khoa], ["pk_khoa_chua_co", false, []]] as const) {
    cb.tt = { ok: true, errors: [], data: { can_bo: true, bat_buoc: false, da_xac_nhan, da_nhap_ma: false, so_ma_con: da_xac_nhan ? 9 : 0, khoa: ds } };
    await ve(ten, xem);
  }
});
