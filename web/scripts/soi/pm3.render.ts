/** PM3: hộp thông báo đủ ba nhóm và các màn hình trống (dữ liệu MÔ PHỎNG). */
import { it, vi } from "vitest";
import Notifications from "../../src/app/[locale]/notifications/page";
import HocSinh from "../../src/app/[locale]/s/[org]/page";
import HsThuThach from "../../src/app/[locale]/s/[org]/thu-thach/page";
import GiaoVien from "../../src/app/[locale]/t/[org]/page";
import GvThuThach from "../../src/app/[locale]/t/[org]/thu-thach/page";
import * as F from "../../tests/fixtures/gg1_d";
import SignInForm from "../../src/components/SignInForm";
import { createElement } from "react";
import { datRest, ve } from "./khung";

// Bước nhập mã nằm trong useActionState: cho phép cảnh đặt sẵn «đã gửi mã».
vi.mock("react", async (goc) => {
  const m = await goc<typeof import("react")>();
  const useActionState = (f: { name?: string }, dau: unknown) => {
    const d = (globalThis as { __daGui?: string }).__daGui;
    return d && f.name === "requestOtp" ? [{ ok: true, data: { email: d }, errors: [] }, () => {}, false] : m.useActionState(f as never, dau as never);
  };
  return { ...m, useActionState };
});
vi.mock("@/app/[locale]/sign-in/actions", () => ({ requestOtp: function requestOtp() {}, verifyOtp: function verifyOtp() {}, signInWithGoogle: function signInWithGoogle() {}, signInWithMicrosoft: function signInWithMicrosoft() {} }));

// Khoá công khai giả, để hàng «Thông báo trên máy này» được dựng (mô-đun đọc khoá lúc nạp).
vi.hoisted(() => { process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "BGia"; });

const truoc = (gio: number) => new Date(Date.now() - gio * 3_600_000).toISOString();
const muc = (i: number, kind: string, gio: number, doc: boolean) => ({
  id: `00000000-0000-4000-8000-0000000009${String(i).padStart(2, "0")}`, kind, payload: { term_id: F.KY }, created_at: truoc(gio),
  read_at: doc ? truoc(0) : null, term_name: "Học kỳ 1 năm 2026-2027", org_slug: F.ORG.slug, org_name: F.ORG.name,
});
const HOP = { chua_doc: 4, muc: [muc(1, "moi_vao_clb", 0.2, false), muc(2, "nhac_han_48h", 1, false), muc(3, "ket_qua_cong_bo", 0.1, false), muc(4, "bien_nhan_nop", 30, false), muc(5, "nhac_dang_ky", 80, true), muc(6, "thong_bao_clb", 200, true)] };

const vao = (P: unknown) => () => (P as (p: unknown) => Promise<React.ReactNode>)({ params: Promise.resolve({ org: F.ORG.slug }), searchParams: Promise.resolve({}) });

it("PM3", async () => {
  datRest({ rpc: { thong_bao_cua_toi: HOP } });
  await ve("pm3_thong_bao", vao(Notifications));
  datRest({ rpc: { thong_bao_cua_toi: { chua_doc: 0, muc: [] } } });
  await ve("pm3_thong_bao_trong", vao(Notifications));
  const chung = { organization: [F.ORG], term: [], club_staff: [], club: [] };
  datRest({ select: chung, rpc: { xem_truoc_clb: null } });
  await ve("pm3_hs_trong", vao(HocSinh));
  datRest({ select: { ...chung, challenge: [], attempt: [] } });
  await ve("pm3_hs_thu_thach_trong", vao(HsThuThach));
  datRest({ select: chung });
  await ve("pm3_gv_thu_thach_trong", vao(GvThuThach));
  datRest({ select: chung, rpc: {} });
  await ve("pm3_gv_trong", vao(GiaoVien));
  (globalThis as { __daGui?: string }).__daGui = "hocsinh@thpt-mau.edu.vn";
  await ve("pm3_nhap_ma", () => createElement("div", { className: "wrap page auth-page" }, createElement(SignInForm, { next: "/", siteKey: null, loi: null, coMicrosoft: false })));
  (globalThis as { __daGui?: string }).__daGui = undefined;
});
