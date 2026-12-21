import { createElement as createElementGoc } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Badge, Button, Dialog, EmptyState, Field, Kbd, Skeleton, ToastProvider, lopNut } from "../src/components/ui";
import { duocPhepPhanTich } from "../src/lib/phan_tich/cau_hinh";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const r = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);
/** createElement với children ở đối số thứ ba nhưng prop `children` bắt buộc: gộp lại cho kiểu. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const createElement = (c: any, props: Record<string, unknown> | null, ...kids: unknown[]) => createElementGoc(c, props, ...(kids as []));

describe("PX1 Button", () => {
  it("mặc định là nút chính, type=button, dùng lại lớp .btn", () => {
    const h = r(createElement(Button, null, "Gửi"));
    expect(h).toContain('type="button"');
    expect(h).toContain('class="btn btn-primary"');
  });
  it("pending khoá nút, đặt aria-busy và đọc nhãn đang xử lý", () => {
    const h = r(createElement(Button, { pending: true, nhanDangXuLy: "Đang gửi", type: "submit" }, "Gửi"));
    expect(h).toContain('aria-disabled="true"');
    expect(h).not.toMatch(/ disabled/);
    expect(h).toContain('aria-busy="true"');
    expect(h).toContain("Đang gửi");
    expect(h).toContain('aria-live="polite"');
  });
  it("không pending thì không có aria-busy", () => {
    expect(r(createElement(Button, null, "x"))).not.toContain("aria-busy");
  });
  it("lopNut dùng được cho liên kết", () => {
    expect(lopNut("secondary", { nho: true, block: true })).toBe("btn btn-secondary btn-small btn-block");
  });
});

describe("PX1 Field", () => {
  it("nối nhãn với ô nhập và gợi ý", () => {
    const h = r(createElement(Field, { label: "Email", hint: "Dùng email trường", name: "email", id: "e" }));
    expect(h).toContain('for="e"');
    expect(h).toContain('id="e"');
    expect(h).toContain('aria-describedby="e-goiy"');
    expect(h).not.toContain("aria-invalid");
  });
  it("có lỗi thì thay gợi ý, aria-invalid, role=alert", () => {
    const h = r(createElement(Field, { label: "Mã", hint: "H", error: "Sai mã", id: "m" }));
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain('aria-describedby="m-loi"');
    expect(h).toContain('role="alert"');
    expect(h).not.toContain("m-goiy");
  });
  it("bộ đếm là vùng aria-live và nằm trong aria-describedby", () => {
    const h = r(createElement(Field, { label: "Mã", count: "3/10", id: "c" }));
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain('aria-describedby="c-dem"');
  });
  it("giữ aria-describedby do người gọi truyền vào", () => {
    const h = r(createElement(Field, { label: "A", hint: "H", id: "k", "aria-describedby": "ngoai" }));
    expect(h).toContain('aria-describedby="ngoai k-goiy"');
  });
  it("multiline sinh textarea", () => {
    expect(r(createElement(Field, { label: "Lý do", multiline: true, id: "t" }))).toContain("<textarea");
  });
});

describe("PX1 các thành phần nhỏ", () => {
  it("Badge giữ chữ và lớp chip; vàng chỉ cho kieu=draw", () => {
    expect(r(createElement(Badge, { kieu: "ok" }, "Đã xếp"))).toBe('<span class="chip chip-ok">Đã xếp</span>');
    expect(r(createElement(Badge, null, "x"))).toBe('<span class="chip">x</span>');
  });
  it("Kbd là thẻ kbd", () => {
    expect(r(createElement(Kbd, null, "K"))).toBe('<kbd class="kbd">K</kbd>');
  });
  it("Skeleton ẩn với trình đọc màn hình và có đúng số dòng", () => {
    const h = r(createElement(Skeleton, { dong: 3 }));
    expect(h).toContain('aria-hidden="true"');
    expect((h.match(/skel-line/g) ?? []).length).toBe(3);
  });
  it("EmptyState có tiêu đề, mô tả, hành động; bỏ phần thiếu", () => {
    const h = r(createElement(EmptyState, { tieuDe: "Chưa có gì", moTa: "Hãy thêm", hanhDong: createElement("a", { href: "/x" }, "Thêm") }));
    expect(h).toContain("Chưa có gì");
    expect(h).toContain("Hãy thêm");
    expect(h).toContain('href="/x"');
    expect(r(createElement(EmptyState, { tieuDe: "A" }))).not.toContain("empty-action");
  });
});

describe("PX1 Dialog và Toast", () => {
  it("Dialog dùng <dialog> gốc có aria-labelledby trỏ đúng tiêu đề và nút đóng có nhãn", () => {
    const h = r(createElement(Dialog, { open: false, onClose: () => {}, title: "Cấp lại mã", closeLabel: "Đóng" }, "Nội dung"));
    expect(h).toContain("<dialog");
    expect(h).not.toMatch(/<dialog[^>]* open/);
    const id = /aria-labelledby="([^"]+)"/.exec(h)?.[1];
    expect(id).toBeTruthy();
    expect(h).toContain(`id="${id}"`);
    expect(h).toContain("Cấp lại mã");
    expect(h).toContain("Đóng");
  });
  it("ToastProvider có sẵn hai vùng live cố định (lịch sự và cảnh báo)", () => {
    const h = r(createElement(ToastProvider, { closeLabel: "Đóng" }, createElement("p", null, "trang")));
    expect(h).toContain('role="status"');
    expect(h).toContain('role="alert"');
  });
  it("ToastProvider render con và vùng thông báo rỗng", () => {
    const h = r(createElement(ToastProvider, { closeLabel: "Đóng" }, createElement("p", null, "trang")));
    expect(h).toContain("<p>trang</p>");
    expect(h).toContain("toast-region");
  });
});

describe("PX1 PostHog: tín hiệu không theo dõi", () => {
  it("GPC hoặc DNT thì không tải; mặc định thì tải", () => {
    expect(duocPhepPhanTich({ globalPrivacyControl: true })).toBe(false);
    expect(duocPhepPhanTich({ doNotTrack: "1" })).toBe(false);
    expect(duocPhepPhanTich({ doNotTrack: "yes" })).toBe(false);
    expect(duocPhepPhanTich({ doNotTrack: "0" })).toBe(true);
    expect(duocPhepPhanTich({ doNotTrack: null })).toBe(true);
    expect(duocPhepPhanTich({})).toBe(true);
    expect(duocPhepPhanTich(undefined)).toBe(true);
  });
});

describe("PX1 CSS: chuyển động có phương án tĩnh, màu chỉ qua token", () => {
  const css = readFileSync(fileURLToPath(new URL("../src/app/ui.css", import.meta.url)), "utf8");
  it("mọi transition / animation / view-transition nằm trong prefers-reduced-motion: no-preference", () => {
    const i = css.indexOf("@media (prefers-reduced-motion: no-preference)");
    expect(i).toBeGreaterThan(0);
    const ngoai = css.slice(0, i);
    expect(ngoai).not.toMatch(/transition\s*:|animation\s*:|@view-transition/);
  });
  it("không có màu thô (hex / rgb / oklch): mọi màu qua token", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|oklch\(/);
  });
});
