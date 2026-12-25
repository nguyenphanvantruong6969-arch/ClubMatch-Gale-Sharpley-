/** GG1 nhóm A: các trang quản trị (dữ liệu MÔ PHỎNG, tests/fixtures/gg1_a.ts). */
import { expect, it, vi } from "vitest";
import { bangGiaA, KY, type Kieu } from "../../tests/fixtures/gg1_a";
import TrangChu from "../../src/app/[locale]/a/[org]/page";
import DsHocKy from "../../src/app/[locale]/a/[org]/hoc-ky/page";
import HocKy from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/page";
import PhanBo from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/phan-bo/page";
import TienDo from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page";
import Lich from "../../src/app/[locale]/a/[org]/hoc-ky/[term]/lich/page";
import { datRest, ve } from "./khung";

vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async () => ({ email: "quantri.truong@thpt-mau.example.edu.vn" }) }));

const p = { params: Promise.resolve({ locale: "vi", org: "thpt-mau", term: KY }), searchParams: Promise.resolve({}) };
/** Trang có thành phần async lồng bên trong (TangCho, TongHop*): dựng được vì `prerender` chờ Suspense. */
const canh: [string, (x: never) => unknown, Kieu, string[]?][] = [
  ["a_chu_open", TrangChu, { phase: "OPEN", moKhoa: true, thieu: 1 }],
  ["a_chu_rong", TrangChu, { rong: true }],
  ["a_chu_publish", TrangChu, { phase: "PUBLISHED" }],
  ["a_chu_luu", TrangChu, { phase: "ARCHIVED" }],
  ["a_ds", DsHocKy, {}],
  ["a_ds_rong", DsHocKy, { rong: true }],
  ["a_hk_setup_rong", HocKy, { phase: "SETUP", rong: true, thieu: 2 }],
  ["a_hk_precheck", HocKy, { phase: "PRECHECK", thieu: 2 }],
  ["a_hk_open", HocKy, { phase: "OPEN" }],
  ["a_hk_demand", HocKy, { phase: "DEMAND_REVIEW" }],
  ["a_hk_publish", HocKy, { phase: "PUBLISHED" }],
  ["a_hk_luu", HocKy, { phase: "ARCHIVED" }],
  ["a_pb_closed_rong", PhanBo, { phase: "CLOSED", rong: true }],
  ["a_pb_demand", PhanBo, { phase: "DEMAND_REVIEW" }],
  ["a_pb_allocated", PhanBo, { phase: "ALLOCATED", chon: true }],
  ["a_pb_publish", PhanBo, { phase: "PUBLISHED", chon: true }],
  ["a_pb_luu", PhanBo, { phase: "ARCHIVED", chon: true }],
  ["a_td_open", TienDo, { phase: "OPEN" }],
  ["a_td_setup", TienDo, { phase: "SETUP", rong: true }],
  ["a_lich", Lich, { phase: "ALLOCATED" }],
  ["a_lich_rong", Lich, { rong: true }],
];

it("dựng các cảnh nhóm A", async () => {
  for (const [ten, Trang, k] of canh) {
    datRest(bangGiaA(k));
    expect(await ve(ten, () => (Trang as (x: unknown) => never)(p))).toContain("portal");
  }
}, 60_000);

it("dựng cảnh gợi ý chỉ tiêu", async () => {
  const { default: GoiYChiTieu } = await import("../../src/components/phan_bo/GoiYChiTieu");
  const { createElement } = await import("react");
  const { createTranslator } = await import("next-intl");
  const { default: vi } = await import("../../messages/vi.json");
  const { goiYMau } = await import("../../tests/fixtures/gg1_a_goi_y");
  const t = createTranslator({ locale: "vi", messages: vi as never, namespace: "hocKy.goiYChiTieu" as never });
  const g = (k: string, v?: Record<string, string | number>) => t(k as never, v as never);
  const h = await ve("a_goiy", () => createElement("div", { className: "wrap page portal" },
    createElement(GoiYChiTieu, { d: goiYMau(), g, thu: async () => ({}), an: { locale: "vi", term: KY } })));
  expect(h).toContain("gy-kn");
});
