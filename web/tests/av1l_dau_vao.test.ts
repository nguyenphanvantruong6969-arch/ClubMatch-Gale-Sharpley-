import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

// AV1 (ASVS 2.2.1): gọi mọi server action với từng ô sai dạng, xem giá trị có tới Data API hay không.
const UID = "00000000-0000-4000-8000-000000000001";
const DAU = "zzDAUzz";
const gui: string[] = [];

const ghiLai: typeof fetch = async (input, init) => {
  gui.push(`${String(input)} ${typeof init?.body === "string" ? init.body : ""}`);
  const url = String(input);
  if (url.includes("/rpc/")) return new Response(JSON.stringify({ ok: true, data: { phase: "OPEN", id: UID }, errors: [] }));
  return new Response(JSON.stringify([{ id: UID }]));
};

vi.mock("server-only", () => ({}));
// Dịch vụ đăng nhập giả: mọi phương thức ghi lại tham số vào cùng sổ với Data API.
const gia = vi.hoisted(() => ({ ghi: ((): void => {}) as (x: string) => void }));
vi.mock("@neon/auth/next/server", () => {
  const nhanh = (ten: string): unknown => new Proxy(async (...a: unknown[]) => { gia.ghi(`AUTH ${ten} ${JSON.stringify(a)}`); return { data: null, error: null }; },
    { get: (f, k) => (k === "then" ? undefined : k in f ? Reflect.get(f, k) : nhanh(`${ten}.${String(k)}`)) });
  return { createNeonAuth: () => nhanh("auth") };
});
vi.mock("next/navigation", () => ({
  redirect: (u: string) => { throw new Error(`CHUYEN ${u}`); },
  notFound: () => { throw new Error("KHONG_CO"); },
  permanentRedirect: (u: string) => { throw new Error(`CHUYEN ${u}`); },
  usePathname: () => "/", useRouter: () => ({}), useSearchParams: () => new URLSearchParams(),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, getAll: () => [], set: () => {}, delete: () => {}, has: () => false }),
  headers: async () => new Headers({ host: "site" }),
}));
vi.mock("@/lib/auth/phien", async () => {
  const { Rest } = await import("../src/lib/db/rest");
  gia.ghi = (x) => { gui.push(x); };
  const rest = new Rest({ url: "https://x.test/neondb" }, "t", (...a) => ghiLai(...a));
  return {
    layPhien: async () => ({ rest, token: "t", uid: UID }),
    layToken: async () => "t",
    idNguoiDung: () => UID,
    emailTrongToken: () => "a@b.vn",
  };
});
// Phiên vừa đăng nhập: việc đòi đăng nhập lại có test riêng (av2c_dang_nhap_lai).
vi.mock("@/lib/auth/vua_dang_nhap", () => ({ chanPhienCu: async () => null }));
vi.mock("@/lib/db/admin", () => ({
  sqlDichVu: () => async (q: unknown, p?: unknown) => { gui.push(`SQL ${JSON.stringify(p ?? [])}`); return [{ kq: { ok: true, data: {}, errors: [] } }]; },
}));

const ID = UID;
/** Giá trị đúng dạng theo tên ô, để thao tác đi được tới lời gọi dữ liệu. */
const CHUNG: Record<string, string> = {
  locale: "vi", org: "truong-a", thu: "3", cho: "3", luot: "3", ngay: "2030-01-05", gia_tri: "2", tran_roi: "1", so_phut: "45",
  so_cho: "20", so_hs: "300", hai_long: "3", chon_lai: "1", diem: "3", diemSan: "3", trang_thai: "dang_xem", pham_vi: "doi_clb",
  het_han: "2030-01-01T10:00", loai: "LIMITED", cau: "hieu", nhan: "1", vai: "student", vai_tro: "truong", email: "a@b.vn",
  code: "123456", next: "/s/truong-a", slug: "truong-b", xac_nhan: "1", uy_quyen: "1", dong_y: "1", hieu: "1", vuot: "1",
  cho_vang: "1", bo: "0", gui: "0", huy: "1", tinh: "Ha Noi", chuc_vu: "Hieu truong", kind: "QUIZ", doKho: "EASY",
  phut: "10", moiCau: "0", diemDat: "5", mixDe: "1", mixVua: "0", mixKho: "0", nguongNhanh: "0", mo: "2030-01-01T10:00",
  dong: "2030-02-01T10:00", ten: "Ten hop le du dai", ly_do: "Ly do hop le du dai", noi_dung: "Noi dung hop le du dai",
  tieu_de: "Tieu de hop le", "cf-turnstile-response": "t", chu_de: "robot",
};
/** Riêng từng thao tác, khi một ô cùng tên cần dạng khác. */
const RIENG: Record<string, Record<string, string>> = {
  chuyenGiaiDoanAction: { den: "OPEN" },
  guiKhieuNaiAction: { loai: "khac" },
  yeuCauXoaAction: { xac_nhan: ID, ma_hs: ID },
  thamGiaAction: { ma: "ABCDEFGH23" },
  nhoMaRoiDangNhap: { ma: "ABCDEFGH23" },
  lienKetAction: { ma: "ABCDEFGH" },
  moKhoaAction: { org: ID },
  // LB4: ô chọn chỗ mới gồm cả buổi và câu lạc bộ.
  doiChoTayAction: { clb: `${ID}:${ID}` },
  luuPhieu: { moNhom: "khong", cho: "20", thanhVien: "5", kyNang: "khong", thuThach: "" },
  luuCauHoi: { kind: "numeric", dapAn: "4", saiSo: "0", stem: "Cau hoi hop le", nhom: "a", diem: "1", sort: "1", doKho: "easy", giaTri: "4" },
};

class Bieu extends FormData {
  doc = new Set<string>();
  constructor(private readonly ten: string, private readonly xau: string | null, private readonly giaTri: string) { super(); }
  private lay(k: string) {
    this.doc.add(k);
    return k === this.xau ? this.giaTri : RIENG[this.ten]?.[k] ?? CHUNG[k] ?? ID;
  }
  get(k: string) { return this.lay(k); }
  getAll(k: string) { return [this.lay(k)]; }
  has(k: string) { this.doc.add(k); return true; }
  // Biểu mẫu điểm danh đọc các ô `tt_<membership_id>` bằng vòng lặp.
  entries(): ReturnType<FormData["entries"]> { return this[Symbol.iterator](); }
  *[Symbol.iterator](): ReturnType<FormData["entries"]> {
    const k = `tt_${ID}`;
    yield [k, this.lay(k) === ID ? "co_mat" : this.giaTri];
  }
}

const tep = (d: string): string[] => readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? tep(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));
const TEP = tep("src").filter((p) => /^["']use server["']/.test(readFileSync(p, "utf8"))).sort();

function moiTruong() {
  vi.stubEnv("NEON_DATA_API_URL", "https://x.test/neondb/rest/v1");
  vi.stubEnv("NEON_AUTH_BASE_URL", "https://auth.test/neondb/auth");
  vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "s".repeat(40));
  vi.stubEnv("AUTH_MICROSOFT_BAT", "1");
}

async function chay(f: (...a: unknown[]) => unknown, bieu: Bieu) {
  try {
    // useActionState gọi (trạng thái trước, formData).
    await (f.length >= 2 ? f(null, bieu) : f(bieu));
  } catch (e) {
    const m = String((e as Error).message);
    if (!m.startsWith("CHUYEN") && m !== "KHONG_CO") return m;
  }
  return "";
}

/**
 * Ô mà giá trị đi nguyên xuống hàm SQL: chữ tự do hoặc ngày giờ (SQL ràng buộc độ dài, mẫu hoặc kiểu), và `id` của câu hỏi
 * (`soan_cau_hoi` ép kiểu uuid và trả lỗi). Thêm ô mới vào đây chỉ sau khi đã thấy ràng buộc đó trong migration.
 */
const DI_NGUYEN: Record<string, string> = {
  doiChoTayAction: "ly_do", xuLyKhieuNaiAction: "tra_loi", datLichAction: "thu_*,bd_*,kt_*,tu,den", themNgayNghiAction: "ten,tu,den",
  taoHocKy: "ten", saoChepHocKyAction: "ten", themBuoi: "ten", themClb: "ten", taoNhomDuTru: "ten", luuLopChuNhiemAction: "lop",
  kyThoaThuanAction: "ten,chuc_vu", yeuCauXoaAction: "ly_do", ghiBuoiAction: "noi_dung,dia_diem", guiNhapAction: "tieu_de,noi_dung",
  duyetNhapAction: "tieu_de,noi_dung", deXuatSuKienAction: "ten,mo_ta,dia_diem", duyetSuKienAction: "ly_do", huySuKienAction: "ly_do",
  tongKetSuKienAction: "tong_ket", guiDonAction: "ten,tinh,chuc_vu,ghi_chu", guiKhieuNaiAction: "noi_dung", guiKhaoSatAction: "nhan_xet",
  tuChoiDonAction: "ly_do", moKhoaAction: "ly_do", luuPhieu: "lich,lyDo", luuGioiThieu: "mo_ta,buoi_thuong_lam,can_chuan_bi,nguoi_phu_trach",
  themBanGiaoAction: "viec_tot,kho_khan,goi_y", suaBanGiaoAction: "viec_tot,kho_khan,goi_y", dangThongBaoAction: "tieu_de,noi_dung",
  luuCauHoi: "id,stem", huyCauAction: "lyDo",
  // Email hay mã học sinh: hàm `dong_phien_truong` so đúng chuỗi trong trường của người gọi.
  dongPhienAction: "ai",
};
/** Thao tác mà bài dò biểu mẫu không đưa tới Data API. `rieng` = có ca riêng bên dưới. */
const KHONG_QUA_BIEU: Record<string, string> = {
  nhapAction: "rieng", luuPushAction: "rieng", xoaPushAction: "rieng", luuDangKy: "rieng", danhDauClb: "rieng",
  nhapNganHang: "tệp JSON: kiểm toàn bộ bằng docJson (tests/thu_thach_ngan_hang.test.ts)",
  thuThayDoi: "trả giao diện; đầu vào qua UUID và docBuocThu",
  nhoMaRoiDangNhap: "chỉ ghi cookie, mã qua chuanHoaMaMoi", quenMaNhoAction: "không nhận đầu vào", daDocNhacTrinhDuyet: "không nhận đầu vào", boQuaGan: "chỉ xoá cookie và quay về",
  requestOtp: "cần Turnstile thật; email kiểm ở flows (tests/auth)",
  vaoBangMa: "cần khoá băm và Turnstile; mã kiểm ở md4 (tests/md4_vao.test.ts)",
  // PK1: không nhận biểu mẫu và đóng khi PASSKEY_BAT tắt; đầu vào sai dạng kiểm ở tests/pk1_passkey.test.ts.
  batDauDangKyAction: "rieng", hoanTatDangKyAction: "rieng", batDauXacNhanAction: "rieng", hoanTatXacNhanAction: "rieng",
  doiTenAction: "rieng", goKhoaAction: "rieng", taoMaAction: "rieng", dungMaAction: "rieng",
  xacNhanPhienBatDauAction: "rieng", xacNhanPhienHoanTatAction: "rieng", xacNhanPhienBangMaAction: "rieng",
  nhapMaDangKyAction: "rieng", themKhoaDauBatDauAction: "rieng", themKhoaDauHoanTatAction: "rieng", doiMucAction: "rieng", capMaDangKyAction: "rieng",
};

async function moiAction() {
  const ra: { ten: string; f: (...a: unknown[]) => unknown }[] = [];
  for (const p of TEP) {
    const mod = (await import(/* @vite-ignore */ `../${p}`)) as Record<string, unknown>;
    for (const [ten, f] of Object.entries(mod)) if (typeof f === "function") ra.push({ ten, f: f as (...a: unknown[]) => unknown });
  }
  return ra;
}

const XAU = `${DAU}'"<>&;/../`;
const lot = () => gui.filter((g) => g.includes(DAU));
const chuanBi = () => {
  vi.stubGlobal("fetch", ghiLai);
  vi.spyOn(console, "log").mockImplementation(() => {});
  moiTruong();
  gui.length = 0;
};

describe("AV1: đầu vào được kiểm trước khi tới CSDL (ASVS 2.2.1)", () => {
  it("server action nhận biểu mẫu: mã định danh, lựa chọn và số sai dạng không tới Data API", async () => {
    chuanBi();
    const thay: Record<string, string> = {};
    const khong: string[] = [];
    for (const { ten, f } of await moiAction()) {
      gui.length = 0;
      const goc = new Bieu(ten, null, "");
      const loi = await chay(f, goc);
      if (!gui.length || loi) khong.push(ten);
      const nguyen: string[] = [];
      for (const k of [...goc.doc]) {
        gui.length = 0;
        await chay(f, new Bieu(ten, k, XAU));
        if (lot().length) nguyen.push(k.startsWith("tt_") ? "tt_*" : k.replace(/_[0-9a-f-]{36}$/, "_*"));
      }
      if (nguyen.length) thay[ten] = [...new Set(nguyen)].join(",");
    }
    expect(thay).toEqual(DI_NGUYEN);
    // Thao tác mới phải tự đi tới Data API với giá trị đúng dạng, hoặc được ghi vào danh sách kèm lý do.
    expect(khong.sort()).toEqual(Object.keys(KHONG_QUA_BIEU).sort());
  }, 120_000);

  it("server action nhận tham số thường: sai dạng thì không gửi", async () => {
    chuanBi();
    const theo = Object.fromEntries((await moiAction()).map((a) => [a.ten, a.f]));
    await theo.luuDangKy(XAU, [], false);
    await theo.luuDangKy(UID, [{ day_id: XAU, clubs: [], medals: {} }], false);
    await theo.luuDangKy(UID, [{ day_id: UID, clubs: [XAU], medals: {} }], false);
    await theo.luuDangKy(UID, [{ day_id: UID, clubs: [UID], medals: { [UID]: XAU } }], false);
    await theo.danhDauClb(XAU, true);
    await theo.nhapAction(XAU, [{}], true);
    await theo.luuPushAction({ endpoint: XAU, p256dh: XAU, auth: XAU });
    await theo.xoaPushAction(XAU.repeat(200));
    expect(gui).toEqual([]);
    await theo.luuDangKy(UID, [{ day_id: UID, clubs: [UID], medals: { [UID]: "GOLD" } }], true);
    expect(gui.length).toBe(1);
  });

  it("route API: tham số đường dẫn và truy vấn sai dạng không tới Data API", async () => {
    chuanBi();
    const ctx = (v: Record<string, unknown>) => ({ params: Promise.resolve(v) }) as never;
    const req = (q = "") => new Request(`https://site/api/x${q}`);
    const bo: [string, (v: string) => Promise<Response>][] = [
      ["dang-ky/[term]/cho", async (v) => (await import("../src/app/api/dang-ky/[term]/cho/route")).GET(req(), ctx({ term: v }))],
      ["danh-sach/[term]", async (v) => (await import("../src/app/api/danh-sach/[term]/route")).GET(req("?kieu=clb"), ctx({ term: v }))],
      ["danh-sach kieu", async (v) => (await import("../src/app/api/danh-sach/[term]/route")).GET(req(`?kieu=${encodeURIComponent(v)}`), ctx({ term: UID }))],
      ["nghien-cuu", async (v) => (await import("../src/app/api/hoc-ky/[term]/nghien-cuu/route")).GET(req(), ctx({ term: v }))],
      ["so-nhap", async (v) => (await import("../src/app/api/hoc-ky/[term]/so-nhap/route")).GET(req(), ctx({ term: v }))],
      ["lich", async (v) => (await import("../src/app/api/lich/[term]/route")).GET(req(), ctx({ term: v }))],
      ["tu-kiem", async (v) => (await import("../src/app/api/tu-kiem/[term]/route")).GET(req(), ctx({ term: v }))],
      ["ngan-hang", async (v) => (await import("../src/app/api/thu-thach/[club]/ngan-hang/route")).GET(req(), ctx({ club: v }))],
      ["media", async (v) => (await import("../src/app/api/media/[...duong]/route")).GET(req(), ctx({ duong: [v] }))],
      ["so-sanh", async (v) => (await import("../src/app/api/so-sanh/[org]/route")).GET(req(), ctx({ org: v }))],
    ];
    for (const [ten, goi] of bo) {
      gui.length = 0;
      const r = await goi(XAU);
      expect(r.status, ten).toBeGreaterThanOrEqual(400);
      expect(lot(), ten).toEqual([]);
    }
  });

  it("mọi route API đều đã được xét", () => {
    const route = tep("src/app/api").filter((p) => p.endsWith("route.ts")).map((p) => p.slice("src/app/api/".length, -"/route.ts".length)).sort();
    expect(route).toEqual([
      // Dò ở trên.
      "dang-ky/[term]/cho", "danh-sach/[term]", "hoc-ky/[term]/nghien-cuu", "hoc-ky/[term]/so-nhap", "lich/[term]", "media/[...duong]",
      "so-sanh/[org]", "thu-thach/[club]/ngan-hang", "tu-kiem/[term]",
      // Có test riêng: callback (dn1_dang_nhap), lam-bai và nhap-diem (xuLyLamBai, xuLyNhapDiem), csp-bao-cao, cron (bí mật), ma-dang-nhap (md3).
      "auth/callback", "cron/thong-bao", "csp-bao-cao", "lam-bai/[hanhDong]", "ma-dang-nhap/phat", "thu-thach/nhap-diem",
      // Không nhận đầu vào quyết định gì: phien không có tham số, toi chỉ có ngôn ngữ để chọn câu chữ.
      "auth/phien", "auth/toi",
    ].sort());
  });
});
