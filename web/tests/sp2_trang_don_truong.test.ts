/** SP2 lô B: ba trạng thái của trang đăng ký trường không phải biểu mẫu (hết lượt, đang chờ, đơn cũ). Dữ liệu MÔ PHỎNG. */
import { prerender } from "react-dom/static";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import viMsg from "../messages/vi.json";

const tai = vi.hoisted(() => ({ don: [] as unknown[] }));
vi.mock("next-intl/server", () => ({
  getMessages: async () => ({}),
  getLocale: async () => "vi",
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: viMsg as never, namespace: namespace as never, timeZone: "Asia/Ho_Chi_Minh" }),
}));
vi.mock("@/app/[locale]/register-school/actions", () => ({ guiDonAction: "/act/gui", rutDonAction: "/act/rut" }));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: { rpc: async () => ({ ok: true, data: tai.don, errors: [] }) } }) }));
vi.mock("@/i18n/navigation", () => ({ redirect: () => null, getPathname: () => "/register-school" }));

import Trang from "../src/app/[locale]/register-school/page";

const don = (i: number, trang_thai: string) => ({
  id: `00000000-0000-4000-8000-00000000080${i}`, ten_truong: `THPT Số ${i}`, trang_thai, ly_do_tu_choi: trang_thai === "tu_choi" ? "Thiếu số điện thoại." : null,
  org_slug: null, created_at: new Date().toISOString(),
});
async function ve(ds: unknown[]): Promise<string> {
  tai.don = ds;
  const { prelude } = await prerender((await Trang({ searchParams: Promise.resolve({}) })) as never);
  return (await new Response(prelude).text()).replace(/<!-- -->/g, "");
}

describe("SP2 lô B: trang đăng ký trường", () => {
  it("hết lượt: không còn biểu mẫu, chỉ ngày gửi lại được; lý do chưa được duyệt vẫn hiện", async () => {
    const h = await ve([don(1, "tu_choi"), don(2, "huy"), don(3, "huy")]);
    expect(h).not.toContain('name="ten"');
    expect(h).toContain("Có thể gửi đơn mới từ ngày");
    expect(h).toContain("Thiếu số điện thoại.");
  });

  it("đang chờ: một cột, «Rút đơn» chỉ mở câu hỏi chứ chưa gửi gì", async () => {
    const h = await ve([don(1, "cho")]);
    expect(h).not.toContain('name="ten"');
    expect(h).not.toContain("/act/rut");
    expect(h).toMatch(/<button type="button"[^>]*aria-expanded="false"[^>]*>(<[^>]+>)*Rút đơn/);
  });

  it("đơn cũ nằm trong một hàng đóng", async () => {
    const h = await ve([don(1, "cho"), don(2, "huy")]);
    const hang = h.match(/<details class="hang-gap"[^>]*>.*<\/details>/s)![0];
    expect(hang).not.toMatch(/^<details[^>]*\sopen/);
    expect(hang).toContain("THPT Số 2");
    expect(hang).not.toContain("THPT Số 1");
  });
});
