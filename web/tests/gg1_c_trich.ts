/** Dựng mọi cảnh nhóm C bằng trang thật (dữ liệu giả) và trích hành động, ô gửi đi, liên kết. */
import "../scripts/soi/thiet_lap";
import { createElement, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { NextIntlClientProvider } from "next-intl";
import { vi } from "vitest";
import viMsg from "../messages/vi.json";

/** Server action thay bằng tên của nó để thấy form gửi đi đâu. */
const ten = (ds: string[]) => Object.fromEntries(ds.map((k) => [k, k]));
vi.mock("@/app/[locale]/cong-cu-clb/actions", () => ten(["deXuatSuKienAction", "duyetNhapAction", "duyetSuKienAction", "huySuKienAction", "tongKetSuKienAction"]));
vi.mock("@/app/[locale]/t/[org]/actions", () => ten(["luuGioiThieu", "luuPhieu", "tangChoAction"]));
vi.mock("@/app/[locale]/t/[org]/thu-thach/actions", () => ten(["luuCaiDat", "luuCauHoi", "nhapNganHang", "xoaCauHoi", "xoaThuThachAction"]));
vi.mock("@/app/[locale]/t/[org]/thu-thach/cham-actions", () => ten(["chamBaiAction", "huyCauAction", "phanCongChamAction"]));
vi.mock("@/app/[locale]/t/[org]/thong-bao-clb/actions", () => ten(["dangThongBaoAction", "xoaThongBaoAction"]));
vi.mock("@/app/[locale]/t/[org]/ho-so-clb/actions", () => ten(["noiHoSoAction", "suaBanGiaoAction", "tachHoSoAction", "themBanGiaoAction", "xoaBanGiaoAction"]));
vi.mock("@/lib/db/admin", () => ({
  sqlDichVu: () => async (_q: string, [ids]: [string[]]) => ids.map((id) => ({ question_id: id, answer_key: { choice: 1 } })),
}));

export async function dungCanh(): Promise<Map<string, string>> {
  const { canhC } = await import("../scripts/soi/c.du_lieu");
  const ra = new Map<string, string>();
  for (const c of canhC) {
    c.dat();
    const noi = (await c.trang()) as ReactNode;
    // eslint-disable-next-line react/no-children-prop -- tệp .ts
    const { prelude } = await prerender(createElement(NextIntlClientProvider, { locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: viMsg as never, children: noi }));
    ra.set(c.ten, await new Response(prelude).text());
  }
  return ra;
}

/** Tập «action|tên ô» của mọi form và tập liên kết; không tính thứ tự hay số lần lặp. */
export function trich(h: string): { form: string[]; lienKet: string[] } {
  const form = new Set<string>();
  for (const m of h.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/g)) {
    const action = /\saction="([^"]*)"/.exec(m[1])?.[1] ?? "";
    const o = [...new Set([...m[2].matchAll(/\sname="([^"]*)"/g)].map((x) => x[1]))].sort();
    form.add(`${action.startsWith("/") ? "GET " + action : action} ${o.join(",")}`);
  }
  const lienKet = new Set([...h.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, "&")));
  return { form: [...form].sort(), lienKet: [...lienKet].sort() };
}
