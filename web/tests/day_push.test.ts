// NF3: thông báo đẩy: nội dung (không lộ gì ngoài câu chung), gửi theo nhóm, máy hỏng, khoá VAPID, quy tắc tin đẩy ở service worker.
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cauHinhPush, guiHangLoat, noiDung, type PushCanGui } from "@/lib/thong_bao/push";
import { khoaSangByte, trangThaiDau } from "@/lib/thong_bao/push_khach";

const Q = createRequire(import.meta.url)(join(__dirname, "..", "public", "sw-quy-tac.js"));
const may = (ep: string, kind = "moi_vao_clb"): PushCanGui =>
  ({ notification_id: `id-${ep}`, kind, term_name: "HK1", org_slug: "vas", endpoint: ep, p256dh: "k", auth: "a" });

describe("NF3 thông báo đẩy", () => {
  it("nội dung là câu của chuông, mở trang thông báo; loại lạ dùng câu chung", () => {
    const n = noiDung(may("https://p/1"));
    expect(n.title).toBe("ClubMatch");
    expect(n.body).toContain("HK1");
    expect(n.url).toBe("/thong-bao");
    expect(noiDung(may("https://p/1", "__proto__")).body).toBe("Bạn có một thông báo mới.");
  });

  it("đếm tin gửi được; 404 và 410 là máy hỏng; lỗi khác bỏ qua", async () => {
    const ma: Record<string, number> = { "https://p/a": 201, "https://p/b": 410, "https://p/c": 404, "https://p/d": 500 };
    const gui = async (d: { endpoint: string }) => {
      const c = ma[d.endpoint];
      if (c >= 400) throw Object.assign(new Error("x"), { statusCode: c });
      return { statusCode: c };
    };
    const kq = await guiHangLoat(gui, Object.keys(ma).map((ep) => may(ep)), 2);
    expect(kq.daGui).toBe(1);
    expect(kq.hong.sort()).toEqual(["https://p/b", "https://p/c"]);
  });

  it("thiếu khoá VAPID thì báo tên biến, không báo giá trị", () => {
    expect(cauHinhPush({})).toEqual({ ok: false, thieu: ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY"] });
    const ok = cauHinhPush({ NEXT_PUBLIC_VAPID_PUBLIC_KEY: "BAbc_-1", VAPID_PRIVATE_KEY: "xYz_-2", NEXT_PUBLIC_SITE_URL: "https://a.vn/" });
    expect(ok).toEqual({ ok: true, cfg: { congKhai: "BAbc_-1", rieng: "xYz_-2", lienHe: "https://a.vn/contact" } });
  });

  it("khoá công khai base64url sang byte; trạng thái ban đầu theo trình duyệt", () => {
    expect([...khoaSangByte("AQID_w")]).toEqual([1, 2, 3, 255]);
    const co = { coKhoa: true, coSw: true, coPush: true, quyen: "default", ios: false, standalone: false };
    expect(trangThaiDau(co)).toBe("chua_bat");
    expect(trangThaiDau({ ...co, coKhoa: false })).toBe("chua_cau_hinh");
    expect(trangThaiDau({ ...co, ios: true })).toBe("can_cai_ios");
    expect(trangThaiDau({ ...co, ios: true, standalone: true })).toBe("chua_bat");
    expect(trangThaiDau({ ...co, quyen: "denied" })).toBe("bi_chan");
    expect(trangThaiDau({ ...co, coPush: false })).toBe("khong_ho_tro");
  });

  it("service worker chỉ mở đường dẫn trong cùng trang", () => {
    expect(Q.docTinDay(JSON.stringify({ title: "A", body: "b", url: "/s/x/ket-qua" })).url).toBe("/s/x/ket-qua");
    for (const url of ["//evil.test", "https://evil.test", "/\\evil.test", "javascript:alert(1)"]) {
      expect(Q.docTinDay(JSON.stringify({ url })).url).toBe("/thong-bao");
    }
    expect(Q.docTinDay("hỏng")).toEqual({ title: "ClubMatch", body: "", url: "/thong-bao", tag: "clubmatch" });
  });
});
