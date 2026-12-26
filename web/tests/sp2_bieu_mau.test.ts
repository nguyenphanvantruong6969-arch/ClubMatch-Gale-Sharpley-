// SP2 lô C: ví dụ trong ô, độ rộng ô, hai ngày trên một hàng, thông báo thẳng mép tờ (PHU_LUC B và C).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const doc = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const msg = { vi: JSON.parse(doc("messages/vi.json")), en: JSON.parse(doc("messages/en.json")) };
const lay = (o: unknown, k: string) => k.split(".").reduce<unknown>((a, p) => (a as Record<string, unknown> | undefined)?.[p], o);

/** Dòng JSX của thẻ mang dấu `moc` (một id hoặc name): từ `<input` hoặc `<Field` gần nhất phía trước tới `/>`. */
const the = (tep: string, moc: string): string[] => {
  const s = doc(tep);
  const ra: string[] = [];
  for (let i = s.indexOf(moc); i >= 0; i = s.indexOf(moc, i + 1)) {
    const dau = Math.max(s.lastIndexOf("<input", i), s.lastIndexOf("<Field", i));
    const cuoi = /\/>(?!\s*=)/.exec(s.slice(i))!;
    ra.push(s.slice(dau, i + cuoi.index + 2));
  }
  expect(ra.length, `${tep}: không thấy ${moc}`).toBeGreaterThan(0);
  return ra;
};

const HK = "src/app/[locale]/a/[org]/hoc-ky";
// [tệp, dấu, số ô, khoá câu ví dụ (đầy đủ), cách mã gọi khoá, lớp độ rộng]
const VI_DU: [string, string, number, string, string, "be-vua" | null][] = [
  [`${HK}/page.tsx`, 'name="ten"', 3, "hocKy.admin.tenViDu", "admin.tenViDu", null],
  [`${HK}/[term]/page.tsx`, 'id="bt"', 1, "hocKy.chiTiet.buoiViDu", "chiTiet.buoiViDu", "be-vua"],
  [`${HK}/[term]/page.tsx`, 'id="nt"', 1, "hocKy.chiTiet.nhomViDu", "chiTiet.nhomViDu", "be-vua"],
  [`${HK}/[term]/page.tsx`, 'id="ct"', 1, "hocKy.chiTiet.clbViDu", "chiTiet.clbViDu", "be-vua"],
  ["src/app/[locale]/a/[org]/thoa-thuan-du-lieu/page.tsx", 'id="ten"', 1, "thoaThuan.tenViDu", "tenViDu", "be-vua"],
  ["src/app/[locale]/a/[org]/thoa-thuan-du-lieu/page.tsx", 'id="cv"', 1, "thoaThuan.chucVuViDu", "chucVuViDu", "be-vua"],
  ["src/components/hoc_ky/NgayNghiChung.tsx", 'id="nn-ten"', 1, "ngayNghi.tenViDu", "tenViDu", "be-vua"],
  ["src/components/cong_cu_clb/DsSuKien.tsx", 'id="sk-ten"', 1, "hocKy.suKien.tenViDu", "tenViDu", null],
  ["src/components/cong_cu_clb/DsSuKien.tsx", 'id="sk-dd"', 1, "hocKy.suKien.diaDiemViDu", "diaDiemViDu", null],
  ["src/components/thong_bao_clb/QuanLyThongBaoClb.tsx", 'id="tieu_de"', 1, "thongBaoClb.tieuDeViDu", "tieuDeViDu", null],
  ["src/app/[locale]/s/[org]/ban-can-su/page.tsx", 'id="tieu_de"', 1, "hocKy.ban.tieuDeViDu", "tieuDeViDu", null],
  ["src/components/thu_thach/CaiDatForm.tsx", 'id="cd-title"', 1, "thuThach.cd.tenViDu", "cd.tenViDu", null],
  ["src/components/SignInForm.tsx", 'id="email"', 1, "auth.emailViDu", "emailViDu", null],
];

describe("SP2 lô C: ví dụ và độ rộng (phụ lục B)", () => {
  it.each(VI_DU)("%s %s", (tep, moc, so, khoa, goi, lop) => {
    const ds = the(tep, moc);
    expect(ds).toHaveLength(so);
    for (const x of ds) {
      expect(x).toContain(`placeholder={t("${goi}")}`);
      if (lop) expect(x).toContain(`className="${lop}"`);
    }
    expect(lay(msg.vi, khoa)).toMatch(/^Ví dụ: /);
    expect(lay(msg.en, khoa)).toMatch(/^Example: /);
  });

  it("lịch sinh hoạt: ví dụ đi qua nhãn của phiếu", () => {
    const [x] = the("src/components/hoc_ky/PhieuThietLapForm.tsx", 'name="lich"');
    expect(x).toContain("placeholder={nhan.lichViDu}");
    expect(x).toContain('className="be-vua"');
    expect(doc("src/app/[locale]/t/[org]/page.tsx")).toContain('lichViDu: t("giaoVien.lichViDu")');
    expect(lay(msg.vi, "hocKy.giaoVien.lichViDu")).toMatch(/^Ví dụ: /);
    expect(lay(msg.en, "hocKy.giaoVien.lichViDu")).toMatch(/^Example: /);
  });

  it("ví dụ đã nằm trong ô thì không còn trong gợi ý", () => {
    for (const l of ["vi", "en"] as const) {
      expect(msg[l].hocKy.admin.tenHint).toBeUndefined();
      expect(msg[l].ngayNghi.tenGoiY).not.toMatch(/ví dụ|for example/i);
    }
  });

  const SO: [string, string][] = [
    ["src/components/cong_cu_clb/NhatKyBuoi.tsx", 'id="b-phut"'],
    ["src/components/vong2/AdminDoiClb.tsx", 'id="dc-tran"'],
    ["src/components/hoc_ky/PhieuThietLapForm.tsx", 'name="phong"'],
    ["src/components/hoc_ky/PhieuThietLapForm.tsx", 'name="cho"'],
    ["src/components/hoc_ky/PhieuThietLapForm.tsx", 'name="thanhVien"'],
    ["src/components/hoc_ky/PhieuThietLapForm.tsx", 'name="diemSan"'],
    ["src/components/hoc_ky/TangCho.tsx", 'name="cho"'],
    ["src/components/thu_thach/CauHoiForm.tsx", 'name="diem"'],
    ["src/components/thu_thach/CaiDatForm.tsx", 'id="cd-phut"'],
    ["src/components/thu_thach/CaiDatForm.tsx", 'id="cd-moicau"'],
    ["src/components/thu_thach/CaiDatForm.tsx", 'id="cd-diemdat"'],
    ["src/components/thu_thach/CaiDatForm.tsx", "name={ten} type=\"number\""],
    ["src/components/thu_thach/CaiDatForm.tsx", 'id="cd-nhanh"'],
    ["src/app/[locale]/t/[org]/thu-thach/[club]/cham/page.tsx", 'name="diem" type="number"'],
    [`${HK}/[term]/page.tsx`, 'id="cc"'],
    ["src/app/[locale]/a/[org]/thanh-vien/page.tsx", 'id="luot"'],
    ["src/app/[locale]/a/[org]/thanh-vien/page.tsx", 'id="ngay" name="ngay"'],
  ];
  it.each(SO)("ô số hẹp: %s %s", (tep, moc) => {
    for (const x of the(tep, moc)) expect(x).toContain('className="be-so"');
  });
});

describe("SP2 lô C: phụ lục C", () => {
  const cungHang = (s: string, a: string, b: string) => {
    const i = s.lastIndexOf('<div className="o-ngan">', s.indexOf(a));
    expect(i).toBeGreaterThan(-1);
    const khoi = s.slice(i, s.indexOf(b));
    // Chưa đóng khối o-ngan giữa hai ô.
    expect((khoi.match(/<div\b/g)?.length ?? 0) - (khoi.match(/<\/div>/g)?.length ?? 0)).toBeGreaterThan(0);
  };
  it("ngày đầu và ngày cuối một hàng", () => cungHang(doc(`${HK}/[term]/lich/page.tsx`), 'id="tu"', 'id="den"'));
  it("giờ mở và giờ đóng một hàng", () => cungHang(doc("src/components/thu_thach/CaiDatForm.tsx"), 'id="cd-mo"', 'id="cd-dong"'));
});

describe("SP2 lô C: mép và khoảng cách (phụ lục C)", () => {
  const css = doc("src/app/globals.css");
  it("thông báo trên hai cột lấn ra lề đúng như tờ ở cột chính", () => {
    expect(css).toMatch(/\.portal > \.notice:has\(~ \.hai-cot\) \{ margin-inline-start: calc\(-1 \* var\(--s-md\)\); padding: var\(--s-md\);/);
    expect(css).toMatch(/\.portal > \.draft-banner:has\(~ \.hai-cot\) \{ margin-inline-start: calc\(-1 \* var\(--s-md\)\); \}/);
  });
  it("hàng lọc dưới tiêu đề không cộng thêm lề vào khoảng cách của trang", () => {
    expect(css).toContain(".page.portal > .form-row { margin-block: 0; }");
  });
});
