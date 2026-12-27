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
