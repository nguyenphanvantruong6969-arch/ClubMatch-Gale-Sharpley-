/**
 * GG1 nhóm C: trang giáo viên và trang dùng chung với admin gọn hơn mà không mất việc nào.
 * `fixtures/gg1_c.json` là tập form và liên kết TRƯỚC khi gấp, dựng từ cùng dữ liệu giả (`scripts/soi/c.du_lieu.ts`).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import truoc from "./fixtures/gg1_c.json";
import { dungCanh, trich } from "./gg1_c_trich";
import MoKhiSai from "../src/components/thu_thach/MoKhiSai";
import NhapCsv from "../src/components/thu_thach/NhapCsv";

let h: Map<string, string>;
beforeAll(async () => { h = await dungCanh(); }, 60_000);
const trang = (k: string) => h.get(k)!;
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

/** Phần thấy được khi chưa chạm gì: nội dung `<details>` đóng bị bỏ, giữ `<summary>`. */
function thay(html: string): string {
  const the = /<(\/?)details\b([^>]*)>/g;
  const ngan: { open: boolean }[] = [];
  let ra = "", tu = 0, an = 0;
  for (let m = the.exec(html); m; m = the.exec(html)) {
    if (!an) ra += html.slice(tu, m.index);
    tu = the.lastIndex;
    if (!m[1]) {
      const open = /\sopen(=|\s|$)/.test(m[2]);
      ngan.push({ open });
      if (!an) {
        ra += m[0];
        if (!open) ra += /^\s*<summary[\s\S]*?<\/summary>/.exec(html.slice(tu))?.[0] ?? "";
      }
      if (!open) an++;
    } else {
      if (!ngan.pop()!.open) an--;
      if (!an) ra += m[0];
    }
  }
  return ra + html.slice(tu);
}
const dem = (s: string, x: string) => s.split(x).length - 1;

describe("GG1 C: không mất việc nào", () => {
  it("mỗi trang giữ đủ form (hành động và tên ô) và liên kết", () => {
    expect([...h.keys()].sort()).toEqual(Object.keys(truoc).sort());
    for (const [k, v] of h) expect(trich(v), k).toEqual((truoc as Record<string, unknown>)[k]);
  });
  it("nhiều nhất một nút chính trong phần đang thấy", () => {
    for (const [k, v] of h) expect(dem(thay(v), "btn-primary"), k).toBeLessThanOrEqual(1);
  });
  it("không trang nào dùng dấu chấm giữa trong chữ mới", () => {
    for (const k of ["c_tt_ds", "c_tt_soan", "c_lop", "c_phieu", "c_dd_ds", "c_tb_ds", "c_a_tb_ds", "c_ds_clb"]) expect(trang(k), k).not.toContain("\u00b7");
  });
});

describe("GG1 C: cái gì thấy, cái gì gấp", () => {
  it("soạn thử thách: câu hỏi và chỗ còn thiếu thấy ngay; cài đặt, xoá thì gấp; nhập tệp thấy ngay (LB4)", () => {
    const v = thay(trang("c_tt_soan"));
    expect(v).not.toContain('name="phut"');
    expect(v).not.toContain('name="stem"');
    expect(dem(v, 'name="tep"')).toBe(1);
    expect(v).not.toContain("Xoá cả thử thách này</button>");
    expect(v).toContain("10 phút, mỗi câu 60 giây");
    expect(v).toContain("1. Câu 1:");
    expect(thay(trang("c_tt_soan_thieu"))).toContain("Cần bổ sung trước khi mở thử thách");
  });
  it("ngân hàng trống thì form thêm câu mở sẵn", () => {
    expect(thay(trang("c_tt_soan_trong"))).toContain('name="stem"');
  });
  it("kết quả: bảng điểm thấy, phân tích gấp nhưng báo số câu cần xem, nhập tệp thấy ngay (LB4); lệch chấm vẫn thấy", () => {
    const v = thay(trang("c_tt_kq"));
    expect(v).toContain("HS100");
    expect(v).toContain("2 câu cần xem");
    expect(v).not.toContain('name="lyDo"');
    expect(dem(v, 'type="file"')).toBe(1);
    expect(thay(trang("c_tt_kq_media"))).toContain("lệch nhau trung bình hơn 1,5 điểm");
  });
  it("chấm: một bài trước mắt, các bài khác gấp; chỉ mã bài và điểm của chính người chấm", () => {
    const v = thay(trang("c_tt_cham"));
    expect(dem(v, 'name="diem"')).toBe(1);
    expect(v).toContain("Đã chấm 5/14 bài");
    expect(trang("c_tt_cham")).not.toMatch(/HS\d{3}|Nguyễn An|10A1/);
  });
  it("thông báo: nháp chờ duyệt đứng đầu và thấy được; ô viết và nội dung đã gửi gấp", () => {
    for (const k of ["c_tb_clb", "c_a_tb_clb"]) {
      const v = thay(trang(k));
      expect(v.indexOf('value="Nhắc mang dụng cụ"')).toBeGreaterThan(0);
      expect(v.indexOf('value="Nhắc mang dụng cụ"')).toBeLessThan(v.indexOf("Viết thông báo"));
      expect(v).not.toContain('id="tieu_de"');
      expect(v).not.toContain("Buổi tới chuyển sang");
    }
    expect(thay(trang("c_tb_clb_trong"))).toContain('id="tieu_de"');
  });
  it("hồ sơ: đọc trước, viết và sửa gấp", () => {
    for (const k of ["c_hoso", "c_a_hoso", "c_hoso_trong"]) expect(thay(trang(k)), k).not.toContain("<textarea");
  });
  it("sự kiện: việc đang chờ thấy, việc đã xong gấp; từ chối và danh sách dài gấp", () => {
    const ds = thay(trang("c_a_sk_ds"));
    expect(ds).toContain("Chờ duyệt");
    expect(ds).toContain("Đã xong");
    expect(ds).not.toContain("Đã huỷ");
    expect(thay(trang("c_a_sk_dexuat"))).not.toContain('name="ly_do"');
    expect(thay(trang("c_sk_duyet"))).not.toContain("Nguyễn An");
    expect(thay(trang("c_sk_homnay"))).toContain('name="co_mat"');
    expect(thay(trang("c_a_sk_tongket"))).not.toContain('name="co_mat"');
  });
  it("phiếu thiết lập nhiều câu lạc bộ: chỉ phiếu đầu tiên chưa điền mở", () => {
    const v = thay(trang("c_home_thietlap"));
    expect(dem(v, 'name="lich"')).toBe(1);
    expect(v).toContain("Đã điền");
    expect(v).toContain("Chưa điền");
  });
});

describe("GG1 C: trang in", () => {
  it("danh sách, phiếu, lớp không gấp gì: mọi thứ có trên giấy", () => {
    for (const k of ["c_ds_clb", "c_ds_lop", "c_a_ds", "c_phieu", "c_a_phieu", "c_lop"]) expect(trang(k), k).not.toContain("<details");
  });
  it("phiếu: lưới chỉ trên màn hình (bản in mỗi phiếu một trang) và mỗi tờ vẫn có chú thích", () => {
    const css = doc("src/app/globals.css");
    expect(css).toMatch(/@media screen and \(min-width: 48rem\) \{\s*\.luoi-the \{ display: grid/);
    expect(css).toContain("@media print { .chi-in { display: block; } }");
    expect(dem(trang("c_phieu"), 'class="muted chi-in"')).toBe(30);
    expect(dem(trang("c_phieu"), "break-before:page")).toBe(29);
  });
});

describe("GG1 C: không form nào kẹt vì ô nằm trong phần gấp", () => {
  it("phần gấp nằm trong form (nút gửi ở ngoài) đều tự mở khi có ô sai", () => {
    let n = 0;
    for (const [k, v] of h) {
      for (const f of v.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)) {
        for (const d of f[1].matchAll(/<details\b([^>]*)>/g)) { expect(d[1], k).toContain("data-mo-khi-sai"); n++; }
      }
    }
    expect(n).toBeGreaterThan(0);
  });
  it("MoKhiSai mở ra khi một ô bên trong báo sai", () => {
    const el = { open: false };
    (MoKhiSai({ ten: "x", children: null }).props as { onInvalidCapture: (e: unknown) => void }).onInvalidCapture({ currentTarget: el });
    expect(el.open).toBe(true);
  });
});

describe("GG1 C: trang kết quả dựng được trên máy chủ", () => {
  type The = { type?: unknown; props?: Record<string, unknown> };
  /** Mọi phần tử trong cây trang trả về, chưa chạy thành phần nào (như lúc máy chủ chuyển sang trình duyệt). */
  function tim(x: unknown, loai: unknown, ra: The[] = []): The[] {
    if (Array.isArray(x)) for (const y of x) tim(y, loai, ra);
    else if (x && typeof x === "object" && "props" in x) {
      if ((x as The).type === loai) ra.push(x as The);
      for (const y of Object.values((x as The).props ?? {})) tim(y, loai, ra);
    }
    return ra;
  }
  it("không truyền hàm cho NhapCsv (thành phần phía trình duyệt)", async () => {
    const { canhC } = await import("../scripts/soi/c.du_lieu");
    for (const ten of ["c_tt_kq", "c_tt_kq_media"]) {
      const c = canhC.find((x) => x.ten === ten)!;
      c.dat();
      const [el] = tim(await c.trang(), NhapCsv);
      expect(el, ten).toBeDefined();
      const props = el.props!;
      expect(JSON.parse(JSON.stringify(props)), ten).toEqual(props);
      expect(Object.values(props).some((v) => typeof v === "function")).toBe(false);
    }
  });
});
