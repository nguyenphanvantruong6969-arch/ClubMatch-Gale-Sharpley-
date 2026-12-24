/** GG1 nhóm D: trang phụ huynh, tài khoản và trang công khai (dữ liệu MÔ PHỎNG). */
import { createElement } from "react";
import { it, vi } from "vitest";
import Landing from "../../src/app/[locale]/page";
import Consent from "../../src/app/[locale]/consent/page";
import Contact from "../../src/app/[locale]/contact/page";
import Demo from "../../src/app/[locale]/demo/page";
import Faq from "../../src/app/[locale]/faq/page";
import How from "../../src/app/[locale]/how-it-works/page";
import Join from "../../src/app/[locale]/join/page";
import Notifications from "../../src/app/[locale]/notifications/page";
import Parent from "../../src/app/[locale]/parent/page";
import Privacy from "../../src/app/[locale]/privacy/page";
import Register from "../../src/app/[locale]/register-school/page";
import Research from "../../src/app/[locale]/research/page";
import SelfCheck from "../../src/app/[locale]/self-check/[term]/page";
import SignIn from "../../src/app/[locale]/sign-in/page";
import SignOut from "../../src/app/[locale]/sign-out/page";
import Terms from "../../src/app/[locale]/terms/page";
import Vao from "../../src/app/[locale]/vao/page";
import * as F from "../../tests/fixtures/gg1_d";
import { datRest, ve } from "./khung";

vi.mock("@/lib/auth/session", () => ({ currentUser: async () => null }));
vi.mock("@/lib/phan_bo/tu_kiem_doc", () => ({
  docTuKiem: async () => ({ ok: true, errors: [], data: { truong: F.ORG.name, hoc_ky: "Học kỳ 1 năm 2026-2027", giai_doan: "APPEAL", cam_ket: "9f2c4a1b".repeat(8), cam_ket_luc: "2026-09-01T02:00:00Z", da_cong_bo: true, hat_giong: 812734651, muoi: "a1b2c3d4".repeat(4), co_goi: true, bam_ket_qua: "77aa11ee".repeat(8) } }),
}));
vi.mock("@/lib/auth/phien", async () => {
  const { kho } = await import("./gia");
  return { layPhien: async () => ({ rest: kho().rest, uid: "u", token: "t" }), layToken: async () => null };
});
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => ({}), neonAuthMiddleware: () => null, createAuthServer: () => ({}), createAuthApiHandler: () => ({}) }));

const phanTu = (P: unknown, lang = "vi") => createElement(P as never, { params: thenable({ locale: lang }), searchParams: thenable({}) } as never);
/** `use()` cần một lời hứa đã xong. */
const thenable = <T>(v: T) => Object.assign(Promise.resolve(v), { status: "fulfilled", value: v });
const trang = (P: unknown, sp: Record<string, string> = {}, them: Record<string, string> = {}, lang = "vi") => () =>
  (P as (p: unknown) => React.ReactNode | Promise<React.ReactNode>)({ params: Promise.resolve({ locale: lang, ...them }), searchParams: Promise.resolve(sp) });

it("cổng ngoài", async () => {
  const don = [{ id: "1", ten_truong: "THPT Chu Văn An", trang_thai: "tu_choi", created_at: "2026-09-01", ly_do_tu_choi: "Chưa xác minh được chức vụ.", org_slug: null }];
  const canh: [string, unknown, Record<string, unknown>][] = [
    ["ph_con", Parent, { con_cua_toi: F.CON, con_co_the_xoa: F.CON.map((c, i) => ({ membership_id: `x${i}`, ten: c.ten, org_name: F.ORG.name, yeu_cau: null })) }],
    ["ph_trong", Parent, { con_cua_toi: [], con_co_the_xoa: [] }],
    ["tb", Notifications, { thong_bao_cua_toi: F.THONG_BAO }],
    ["tb_trong", Notifications, { thong_bao_cua_toi: { chua_doc: 0, muc: [] } }],
    ["dk_truong", Register, { don_dang_ky_cua_toi: don }],
  ];
  for (const [ten, P, rpc] of canh) {
    datRest({ rpc, select: { school_application: don } });
    await ve(ten, trang(P));
  }
  datRest({ select: { consent: [] } });
  await ve("dong_y", trang(Consent));
  await ve("join", trang(Join, { ma: "ABC23456" }));
  await ve("vao", trang(Vao));
  await ve("dang_nhap", trang(SignIn));
  await ve("dang_xuat", phanTu(SignOut));
  await ve("tu_kiem", trang(SelfCheck, {}, { term: F.KY }));
});

it("trang công khai", async () => {
  for (const [ten, P] of [["ck_chu", Landing], ["ck_how", How], ["ck_demo", Demo], ["ck_faq", Faq], ["ck_research", Research], ["ck_contact", Contact], ["ck_privacy", Privacy], ["ck_terms", Terms]] as const) {
    await ve(ten, phanTu(P));
  }
});
