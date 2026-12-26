/** PM3: hộp thông báo dựng thật (dữ liệu MÔ PHỎNG): nhóm, hàng cài đặt đứng trước danh sách, tên trường, menu điện thoại. */
import "../scripts/soi/thiet_lap";
import { createElement, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi as gia } from "vitest";
import vi from "../messages/vi.json";
import { datRest } from "../scripts/soi/gia";

// Khoá công khai giả: mô-đun của hàng thông báo đẩy đọc nó lúc nạp.
gia.hoisted(() => { process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "BGia"; });
gia.mock("@/components/TaiKhoanNav", () => ({ default: () => null }));
gia.mock("@/components/NavLinks", () => ({ default: () => null }));
gia.mock("@/components/ChuyenCheDo", () => ({ default: () => null }));
gia.mock("@/components/LocaleSwitch", () => ({ default: () => null }));

async function dung(noi: ReactNode): Promise<string> {
  // eslint-disable-next-line react/no-children-prop -- tệp .ts
  const { prelude } = await prerender(createElement(NextIntlClientProvider, { locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: vi as never, children: noi }));
  return (await new Response(prelude).text()).replace(/<!-- -->/g, "").replace(/<\/?chu-[ntb][^>]*>/g, "");
}
const trang = async (muc: unknown[]) => {
  datRest({ rpc: { thong_bao_cua_toi: { chua_doc: muc.length, muc } } });
  const P = (await import("../src/app/[locale]/notifications/page")).default;
  return dung(await P({ searchParams: Promise.resolve({}) }));
};
const tin = (i: number, kind: string, truong = "a") => ({ id: `n${i}`, kind, payload: {}, read_at: null, created_at: new Date(Date.now() - 60_000).toISOString(), term_name: "Học kỳ 1", org_slug: truong, org_name: `Trường ${truong}` });

describe("PM3: trang thông báo", () => {
  it("một nhóm «Quan trọng» vẫn hiện tiêu đề; nhóm thường đứng một mình thì ẩn với mắt", async () => {
    expect(await trang([tin(1, "moi_vao_clb")])).toContain("<h2>Quan trọng</h2>");
    expect(await trang([tin(1, "ket_qua_cong_bo")])).toContain('<h2 class="visually-hidden">Hôm nay</h2>');
  });

  it("hàng «Thông báo trên máy này» có từ đầu và đứng trước thông báo đầu tiên", async () => {
    const h = await trang([tin(1, "ket_qua_cong_bo")]);
    expect(h).toContain("Thông báo trên máy này");
    expect(h.indexOf("Thông báo trên máy này")).toBeLessThan(h.indexOf("notice-item"));
    expect(h).toContain(vi.thongBaoDay.trangThai.dang_kiem);
  });

  it("tên trường chỉ hiện khi hộp thư có nhiều trường", async () => {
    expect(await trang([tin(1, "ket_qua_cong_bo"), tin(2, "thong_bao_clb")])).not.toContain("Trường a");
    expect(await trang([tin(1, "ket_qua_cong_bo"), tin(2, "thong_bao_clb", "b")])).toContain(", Trường a");
  });
});

describe("PM3: menu điện thoại", () => {
  it("giao diện và ngôn ngữ là hai hàng có tên", async () => {
    const M = (await import("../src/components/MenuPopover")).default;
    const h = await dung(createElement(M));
    expect(h.match(/class="menu-hang"/g)).toHaveLength(2);
    for (const s of [vi.px2.nhan, vi.lang.label]) expect(h).toContain(`<span>${s}</span>`);
  });
});
