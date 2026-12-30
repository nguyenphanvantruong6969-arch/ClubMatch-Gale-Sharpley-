import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

// PX9 (Truong, 2026-12-22): trang đầu có nút đăng nhập và lợi ích rõ; trang đăng nhập nằm giữa; bớt "vẻ AI".
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const css = doc("src/app/globals.css").replace(/\/\*[\s\S]*?\*\//g, "");
const trang = doc("src/app/[locale]/page.tsx");
const chayThu = doc("src/app/[locale]/demo/page.tsx");

describe("PX9: lối đăng nhập rõ ràng", () => {
  it("TD3: phần mở đầu chỉ một nút vào bằng mã; đăng nhập ở đầu trang (LG8: không còn Đăng ký)", () => {
    const hero = trang.slice(trang.indexOf('className="hero"'), trang.indexOf("<VaiTro />"));
    expect(hero).toContain('<TaiKhoanNav kieu="hero" khach={<Link href="/vao" className="btn btn-primary">');
    expect(trang.match(/<Link /g)).toHaveLength(1);
    const dau = doc("src/components/TaiKhoanNav.tsx");
    expect(dau).toContain('<Link href="/sign-in" className="btn btn-secondary">');
    expect(dau).not.toContain("dang-ky");
    const vao = doc("src/app/[locale]/sign-in/page.tsx");
    expect(vao).not.toContain("<PortalTabs");
    expect(vao).toContain('<Link href="/register-school">');
  });
  it("nút tài khoản ở đầu trang hiện ở mọi bề rộng; sáng / đêm và ngôn ngữ vẫn có trong menu màn hẹp", () => {
    expect(css).toMatch(/\.account-nav \{ display: flex;/);
    const menu = doc("src/components/MenuPopover.tsx");
    expect(menu).toContain("<ChuyenCheDo />");
    expect(menu).toContain("<LocaleSwitch />");
  });
});

describe("PX9: trang có một biểu mẫu ngắn nằm giữa màn hình", () => {
  it("auth-page là cột hẹp, và .wrap căn giữa cột đó", () => {
    expect(css).toMatch(/\.auth-page \{[^}]*max-width: calc\(26rem/);
    expect(css).toMatch(/\.wrap \{[^}]*margin-inline: auto/);
  });
  it.each(["sign-in", "vao", "join", "sign-out", "consent"])("/%s dùng auth-page", (p) => {
    expect(doc(`src/app/[locale]/${p}/page.tsx`)).toMatch(/className="wrap page auth-page/);
  });
});

describe("PX9: bớt vẻ AI", () => {
  it("trang chủ không có nhãn nhỏ phía trên tiêu đề, không có mảng nền màu thương hiệu", () => {
    expect(trang).not.toMatch(/eyebrow|className="band/);
    expect(css).not.toMatch(/background: var\(--brand\)/);
  });
  it("hình minh hoạ là màn hình sản phẩm; ghi chú dữ liệu mẫu chỉ còn cho trình đọc màn hình (PX22)", () => {
    const xem = doc("src/components/trang/XemTruocSanPham.tsx");
    expect(xem).toContain("<ResultBlock />");
    expect(vi.sample.label).toMatch(/Dữ liệu mẫu/);
    expect(en.sample.label).toMatch(/Sample data/);
  });
  it("lời trang chủ không dùng gạch dài và không nêu số liệu", () => {
    for (const h of [vi.home, en.home]) expect(JSON.stringify(h).replace(/"p\d"/g, "")).not.toMatch(/—|\d/);
  });
});

describe("PX14 + TD3: trang đầu tối giản, tự thử ở trang Chạy thử", () => {
  it("trang đầu: mở đầu rồi các ô theo vai; không demo, không thẻ lợi ích, không danh sách lối vào", () => {
    expect(trang.indexOf("<VaiTro />")).toBeGreaterThan(trang.indexOf('className="hero"'));
    expect(trang).not.toMatch(/Lazy|LoiIch|people-h|cta-h/);
    const vai = doc("src/components/trang/VaiTro.tsx");
    expect([...vai.matchAll(/khoa: "(\w+)"/g)].map((m) => m[1])).toEqual(["hs", "truong", "gv", "ph"]);
    expect(vai).not.toMatch(/<a |<button/);
    expect(vai.match(/<Link [^>]*>/g)).toEqual(['<Link href="/demo" className="btn btn-secondary">']);   // một nút sang Chạy thử ở cuối trang
  });
  it("trang Chạy thử: mô phỏng từng bước đứng đầu, rồi ba demo; lợi ích ở trang Cách hoạt động", () => {
    const vt = ["<DemoClient />", "<HocSinhLazy hinh={HINH} />", "<CaTruongLazy />", "<ThayCoLazy />"].map((x) => chayThu.indexOf(x));
    expect(vt.every((v) => v > 0)).toBe(true);
    expect(vt).toEqual([...vt].sort((a, b) => a - b));
    expect(doc("src/app/[locale]/how-it-works/page.tsx")).toContain("<LoiIch />");
  });
  it("phần mở đầu là mục riêng: cao trọn màn hình đầu, có đường kẻ ngăn với ô lợi ích", () => {
    expect(css).toMatch(/\.hero \{[^}]*min-block-size: calc\(100svh - var\(--header-h\)[^}]*border-block-end: 1px solid/);
  });
  it("VL3 (Truong, 2026-12-28): bỏ ô xếp cả trường, lợi ích là thẻ trượt; không nêu con số mô phỏng nào (PX18)", () => {
    const o = doc("src/components/trang/LoiIch.tsx");
    expect(o).not.toMatch(/o-chinh|chayTruong|haiCach|soSanh/);
    expect(o).toMatch(/const THE = \["lyDo"/);   // lý do của kết quả là thẻ đầu, cùng kiểu với các thẻ khác
    // PX18: nơi còn nêu con số thì vẫn phải ghi mô phỏng.
    const ca = doc("src/components/trang/CaTruongDemo.tsx");
    expect(ca).toContain("soSanh.nhanh.doi");
    expect(vi.home.truong.body).toContain("trường mô phỏng");
  });
});

describe("PX18: lời các ô lợi ích theo ảnh Truong đánh dấu", () => {
  it("dùng đúng câu Truong chọn (hai câu mơ hồ được thay ở BT11), bỏ hẳn các dòng bị gạch", () => {
    const l = vi.home.loiIch;
    expect(vi.sample.chip).toBe("Trúng nguyện vọng 2");
    expect(l.points.p1.text).toBe("Ai cũng kiểm tra được số bốc thăm có bị thay hay không.");
    expect(l.points.p2.text).toBe("Giáo viên thấy số phiếu của từng lớp và nhắc học sinh chưa nộp trước khi hết hạn.");
    expect(l.points.p5.term).toBe("Chạy được khi không có mạng");
    for (const x of [vi, en]) expect(x.home.loiIch).not.toHaveProperty("chinh");   // VL3
    expect(JSON.stringify(l)).not.toMatch(/canh giờ mở đơn|Phụ huynh hỏi/);
    // Câu liền, không phẩy giữa câu; gọi «học sinh», không gọi «bạn».
    for (const o of [l.lyDo, ...Object.values(l.points)]) expect(JSON.stringify(Object.values(o))).not.toMatch(/[^"],|\bbạn\b/i);
    expect(vi.sample.reason).not.toMatch(/bạn/i);
    // Truong, 2026-12-28: bảng kết quả mẫu trong thẻ được thay bằng câu này.
    expect(l.lyDo.text).toBe("Kết quả của từng học sinh được giải thích rõ ràng với số liệu cụ thể.");
  });
});

describe("PX22: chữ to hơn trên màn hình lớn", () => {
  it("cỡ chữ gốc tính bằng phần trăm, tăng theo bề rộng, để tôn trọng cỡ chữ người dùng đặt", () => {
    const co = [...css.matchAll(/@media \(min-width: ([\d.]+)rem\) \{ html \{ font-size: ([\d.]+)%; \} \}/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(co).toHaveLength(3);
    for (let i = 1; i < 3; i++) { expect(co[i][0]).toBeGreaterThan(co[i - 1][0]); expect(co[i][1]).toBeGreaterThan(co[i - 1][1]); }
    expect(co[0][1]).toBeGreaterThan(100);
  });
});

describe("PX15: theo ảnh Truong gửi", () => {
  const demo = (f: string) => doc(`src/components/trang/${f}`);
  it("mục lợi ích có tên mục (TD3: ở trang Cách hoạt động, tiêu đề nhìn thấy như các mục khác của trang)", () => {
    expect(doc("src/app/[locale]/how-it-works/page.tsx")).toContain('<h2 id="loi-h">');
  });
  it("tên và điểm trong ngoặc luôn cùng một dòng, ở cả hai ngôn ngữ", () => {
    const c = demo("demo_chung.tsx");
    expect(c).toContain('x.replace(/ /g, "\\u00a0")');
    expect(c).toContain("dinh(`${ten(x, l)} (${so(x, c.club, l)})`)");
  });
  it("demo giáo viên: lời Việt và Anh cùng ý, bấm tên để đọc lý do", () => {
    expect(vi.home.phone).toEqual({ title: "Thử làm giáo viên", body: "Bấm tên học sinh để đọc lý do." });
    expect(en.home.phone).toEqual({ title: "Try it as a teacher", body: "Tap a name to see why." });
  });
  it("chữ phụ đậm hơn trước; chuyển động của demo chỉ chạy khi không chọn giảm chuyển động", () => {
    const m = doc("src/app/tokens.css").match(/--c-on-variant:\s*oklch\(([\d.]+)/);
    expect(Number(m![1])).toBeLessThanOrEqual(0.445); // PM1: chữ phụ #57534e (Truong, 2026-12-25); tương phản ≥ 5.7:1 trên mọi nền
    const mp = demo("MoPhong.css");
    expect(mp.indexOf("animation: mp-hien")).toBeGreaterThan(mp.indexOf("prefers-reduced-motion: no-preference"));
  });
});

describe("PX17: logo mở ra ở phần mở đầu", () => {
  const hinh = doc("src/components/trang/LogoLon.tsx");
  const kieu = doc("src/components/trang/LogoLon.css").replace(/\/\*[\s\S]*?\*\//g, "");
  it("đứng cuối phần mở đầu, sau tiêu đề, nút và liên kết chạy thử", () => {
    const hero = trang.slice(trang.indexOf('className="hero"'), trang.indexOf("<VaiTro />"));
    expect(hero.indexOf("<LogoLon />")).toBeGreaterThan(hero.indexOf('className="hero-actions"'));
  });
  it("mười câu lạc bộ khác nhau ở mỗi ngôn ngữ, mỗi câu lạc bộ một vị trí", () => {
    for (const h of [vi.home, en.home]) expect(new Set(h.logoLon.clb).size).toBe(10);
    const viTri = hinh.slice(hinh.indexOf("VI_TRI"), hinh.indexOf("];"));
    expect(viTri.match(/\[\d+, \d+\]/g)).toHaveLength(10);
  });
  it("là một hình có mô tả; phẳng, chỉ dùng màu trong bộ token; chuyển động nằm riêng ở MoDau.css (PX20)", () => {
    expect(hinh).toContain('<TheoChuot className="logo-lon" nhan={t("moTa")}>');
    expect(doc("src/components/trang/TheoChuot.tsx")).toContain('role="img" aria-label={nhan}');
    expect(kieu).not.toMatch(/animation|transition|shadow|gradient|#[0-9a-f]{3,8}\b|oklch/i);
  });
  it("chữ không co theo hình: cỡ chữ lấy từ token, nhỏ nhất là nhãn", () => {
    const co = [...kieu.matchAll(/font-size: ([^;]+);/g)].map((m) => m[1]);
    expect(co.length).toBeGreaterThan(0);
    for (const c of co) expect(["var(--fs-label)", "var(--fs-body)"]).toContain(c);
  });
});
