/**
 * GG1, lượt cuối: luật chung cho cả trang (DESIGN.md mục 8): không eyebrow, không xưng hô thân mật, chữ trên màn hình từ
 * 15px, mức độ giữa gọi là «Trung bình».
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

const tep = (goc: string, duoi: RegExp): string[] =>
  readdirSync(goc).flatMap((x) => { const p = join(goc, x); return statSync(p).isDirectory() ? tep(p, duoi) : duoi.test(x) ? [p] : []; });
const doc = (p: string) => readFileSync(p, "utf8");
const chuoi = (o: unknown, k = ""): [string, string][] =>
  typeof o === "string" ? [[k, o]] : Object.entries(o as Record<string, unknown>).flatMap(([x, v]) => chuoi(v, k ? `${k}.${x}` : x));

/**
 * Được giữ lời cũ: văn bản pháp lý và đồng ý (điều khoản, quyền riêng tư, thoả thuận dữ liệu, đồng ý có ghi phiên bản,
 * bảng cookie có PHIEN_BAN_DONG_Y).
 */
const MIEN = /^(privacy|terms|dongY|thoaThuan)\.|^ck\.(moTa|treEm|doLuongMoTa|tomTat)$|^phuHuynh\.nhap\.dongY/;
const THAN_MAT = /(?<![\wÀ-ỹ{])(bạn|mình|thầy|anh chị|con(?! số)|em|nhé|ạ|nha|cảm ơn|quý|vui lòng|kính mời)(?![\wÀ-ỹ}])|!/i;
const boThuatNgu = (s: string) => s.replace(/trẻ em/gi, "").replaceAll("{em}", "").replaceAll("{con}", "");

describe("GG1: không eyebrow", () => {
  it("chỉ chân trang còn dùng .eyebrow", () => {
    const con = tep("src", /\.tsx$/).filter((p) => /className="[^"]*\beyebrow\b/.test(doc(p)));
    expect(con).toEqual(["src/components/SiteFooter.tsx"]);
  });
});

describe("GG1: lời chuyên nghiệp, không xưng hô thân mật", () => {
  it("chuỗi giao diện và thông báo tiếng Việt", () => {
    const sai = chuoi(vi).filter(([k, v]) => !MIEN.test(k) && THAN_MAT.test(boThuatNgu(v))).map(([k, v]) => `${k}: ${v}`);
    expect(sai).toEqual([]);
  });
  it("chữ viết thẳng trong thư nhắc, trang ngoại tuyến và mã giao diện", () => {
    const boChuThich = (s: string) => {
      let ra = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
      // Lặp đến khi không đổi: một lượt có thể để lại «<!--» ghép từ hai mảnh.
      let truoc: string;
      do {
        truoc = ra;
        ra = ra.replace(/<!--[\s\S]*?-->/g, "");
      } while (ra !== truoc);
      return ra;
    };
    for (const p of [...tep("src", /\.tsx?$/), "public/offline.html"]) {
      expect(boChuThich(doc(p)), p).not.toMatch(/(?<![\wÀ-ỹ])(Bạn|bạn|[Tt]hầy cô|[Aa]nh chị|[Cc]ảm ơn|nhé)(?![\wÀ-ỹ])/);
    }
  });
  it("tiếng Anh không cảm ơn, không «please»", () => {
    const sai = chuoi(en).filter(([k, v]) => !MIEN.test(k) && !k.startsWith("ck.") && /\b(please|thank you|thanks(?! to))\b|!/i.test(v)).map(([k]) => k);
    expect(sai).toEqual([]);
  });
});

describe("GG1: chữ đủ to", () => {
  it("không cỡ chữ nào trên màn hình dưới 0.9375rem", () => {
    expect(doc("src/app/tokens.css")).toContain("--fs-label: 0.9375rem;");
    for (const p of tep("src", /\.css$/)) {
      // Bản in đo bằng pt và không tính; chữ trong SVG đo theo viewBox (soi bằng scripts/soi/chup.mjs, cột chu_nho).
      const css = doc(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media print \{(?:[^{}]|\{[^{}]*\})*\}/g, "");
      for (const [, co, donVi] of css.matchAll(/font-size:\s*([\d.]+)(rem|px|pt)/g)) {
        const rem = donVi === "rem" ? Number(co) : Number(co) / 16;
        const trongSvg = donVi === "px" && /\.(o-hinh|mp-truong) text/.test(css);
        if (!trongSvg) expect(rem, `${p}: ${co}${donVi}`).toBeGreaterThanOrEqual(0.9375);
      }
    }
  });
});

describe("GG1: mức độ giữa là «Trung bình»", () => {
  it("độ khó và tốc độ", () => {
    expect(vi.demo.controls.normal).toBe("Trung bình");
    expect(vi.thuThach.doKho.medium).toBe("Trung bình");
    expect(vi.thuThach.cd.coCauHint).toContain("4 dễ, 4 trung bình, 2 khó");
    expect(vi.hocKy.loi.cau_do_kho_sai).toContain("Dễ, Trung bình hoặc Khó");
  });
});

describe("GG1: không dùng dấu « » trên giao diện (Truong, 2026-12-24)", () => {
  it.each([["vi", vi], ["en", en]] as const)("%s", (_l, m) => {
    expect(JSON.stringify(m)).not.toMatch(/[«»]|<<|>>/);
  });
});

describe("GG3: câu đầy đủ, không cụt (Truong, 2026-12-24)", () => {
  const phang = (o: unknown, p = ""): [string, string][] =>
    typeof o === "string" ? [[p, o]] : Object.entries(o as object).flatMap(([k, v]) => phang(v, p ? `${p}.${k}` : k));
  const cau = phang(vi).filter(([k]) => !/^(privacy|terms|draft|ck|thoaThuan)\.|dongY/.test(k));

  it("tên giai đoạn nằm giữa câu thì viết thường", () => {
    const giua = vi.hocKy.giaiDoanTrongCau;
    expect(Object.keys(giua)).toEqual(Object.keys(vi.hocKy.giaiDoan));
    for (const x of Object.values(giua)) expect(x[0]).toBe(x[0].toLowerCase());
    for (const [k, v] of cau) expect(v, k).not.toMatch(/giai đoạn (Chuẩn bị|Kiểm tra|Nhận đăng ký|Xem nhu cầu|Khiếu nại|Theo dõi)/);
  });
  it("viết đủ «câu lạc bộ» thay cho CLB, trừ tiêu đề cột bảng; loại câu lạc bộ viết thường", () => {
    for (const [k, v] of cau) if (k !== "danhSach.cot.clb") {
      expect(v, k).not.toMatch(/\bCLB\b(?!\.)/);
      expect(v, k).not.toMatch(/câu lạc bộ (Tự do|Tuyển chọn|Giới hạn)(?![\p{L}])/u);
    }
  });
  it("lỗi chặn chuyển giai đoạn luôn chỉ ra việc cần làm", () => {
    const l = vi.hocKy.loi;
    for (const s of [l.chua_co_ngay, l.chua_co_clb, l.ngay_thieu_clb_tu_do, l.ngay_thieu_suc_chua, l.tuyen_chon_chua_duyet, l.tuyen_chon_thieu_thu_thach, l.chua_co_lan_xep]) expect(s).toMatch(/\. Hãy /);
  });
});
