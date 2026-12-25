import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { docFlash } from "../src/lib/portal/dieu_huong";

// PX31: lời báo gọi tên kết quả, lỗi chỉ cách đi tiếp (DESIGN.md mục 8, luật L19, L20).
function* chu(o: unknown, p = ""): Generator<[string, string]> {
  if (typeof o === "string") yield [p, o];
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) yield* chu(v, p ? `${p}.${k}` : k);
}
const VI = [...chu(vi)];
const EN = [...chu(en)];
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

describe("PX31: câu chữ", () => {
  it("không lời xác nhận nào chỉ nói «Đã lưu.»", () => {
    expect(VI.filter(([, x]) => /^Đã (lưu|xoá|gửi|xong|cập nhật|thêm|sửa)( thay đổi)?\.$/.test(x))).toEqual([]);
    expect(EN.filter(([, x]) => /^(Saved|Deleted|Sent|Done|Updated|Added|Changes saved)\.$/.test(x))).toEqual([]);
  });

  it("không lỗi nào dừng ở «không hợp lệ», và không trách người dùng", () => {
    expect(VI.filter(([, x]) => /không hợp lệ/i.test(x))).toEqual([]);
    expect(VI.filter(([, x]) => /đã nhập sai|lỗi của (bạn|em)/i.test(x))).toEqual([]);
    expect(EN.filter(([, x]) => /\b(invalid|illegal)\b/i.test(x))).toEqual([]);
  });

  it("mọi việc lưu ở trang học kỳ có câu riêng, có đủ hai thứ tiếng và được trang nhận", () => {
    const ma = [...doc("src/app/[locale]/a/[org]/hoc-ky/actions.ts").matchAll(/ok: "(\w+)"/g)].map((m) => m[1]);
    expect(ma.length).toBeGreaterThanOrEqual(12);
    expect(new Set(ma).size).toBe(ma.length);
    for (const k of ma) {
      expect((vi.hocKy.chiTiet as Record<string, string>)[k], k).toBeTruthy();
      expect((en.hocKy.chiTiet as Record<string, string>)[k], k).toBeTruthy();
      expect(docFlash({ ok: k }), k).toMatchObject({ ok: k });
    }
  });

  it("phiếu đã nộp nói rõ giờ nộp và hạn sửa của chính phiếu đó", () => {
    for (const m of [vi, en]) for (const x of ["{luc}", "{han}"]) expect(m.dangKy.daNop).toContain(x);
    expect(doc("src/app/[locale]/s/[org]/page.tsx")).toContain("nopLuc={d.nopLuc}");
  });

  it("mọi lời xác nhận sau một việc đều tới được trang: có trong danh sách nhận và có chữ ở hai thứ tiếng", () => {
    const loi: string[] = [];
    const coChu = (m: unknown, k: string) => [...chu(m)].some(([p]) => p.endsWith(`.${k}`));
    const duyet = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) duyet(p);
        else if (/\.tsx?$/.test(f)) for (const m of readFileSync(p, "utf8").matchAll(/ok: "(\w+)"/g)) {
          if (m[1] === "daGuiKhaoSat") continue; // trang khảo sát tự có câu của nó (bs1)
          if (!docFlash({ ok: m[1] }) || !coChu(vi, m[1]) || !coChu(en, m[1])) loi.push(`${f}: ${m[1]}`);
        }
      }
    };
    duyet(join(__dirname, "../src/app"));
    expect(loi).toEqual([]);
  });
});
