/** GG1 nhóm D: cảnh soi các trang của học sinh (dữ liệu MÔ PHỎNG). */
import { expect, it, vi } from "vitest";
import KetQua from "../../src/app/[locale]/s/[org]/ket-qua/page";
import Home from "../../src/app/[locale]/s/[org]/page";
import { bangKetQua, CLB, DAI, KY, NGAY, ORG, XEM_TRUOC, type CanhKq } from "../../tests/fixtures/gg1_d";
import { restGia } from "../../tests/fixtures/th1";
import { datRest, ve } from "./khung";

// Bước của phiếu đăng ký nằm trong useState: cho phép cảnh chọn bước để soi.
vi.mock("react", async (goc) => {
  const m = await goc<typeof import("react")>();
  const useState = (v: unknown) => {
    const b = (globalThis as { __buoc?: unknown }).__buoc;
    return m.useState(b && typeof v === "function" === false && (v as { kieu?: string } | null)?.kieu === "chon" ? b : v);
  };
  return { ...m, useState };
});

const vaoTrang = (P: typeof KetQua, sp: Record<string, string> = {}) => () => P({ params: Promise.resolve({ org: ORG.slug }), searchParams: Promise.resolve(sp) });

it("kết quả", async () => {
  const canh: [string, CanhKq, string[]?][] = [
    ["kq_xep", { khongLoiMoi: true }],
    ["kq_day", { vong2: true }],
    ["kq_theo_doi", { phase: "MONITORING", khongLoiMoi: true }],
    ["kq_trong", { trong: true }],
  ];
  for (const [ten, k, mo] of canh) {
    datRest(bangKetQua(k));
    expect(await ve(ten, vaoTrang(KetQua), { mo })).toContain("Kết quả");
  }
});

const PHIEU = { d1: CLB.slice(0, 5) };
function bangDangKy(daNop = false) {
  const xep = PHIEU.d1;
  return {
    select: {
      organization: [ORG],
      term: [{ id: KY, org_id: ORG.id, name: "Học kỳ 1 năm 2026-2027", phase: "OPEN", opens_at: null, closes_at: new Date(Date.now() + 4.98 * 86_400_000).toISOString(), copied_from: null }],
      session_day: NGAY,
      club: CLB,
      registration: [daNop ? { id: "r", status: "submitted", submitted_at: "2026-12-29T02:00:00Z" } : { id: "r", status: "draft", submitted_at: null }],
      preference: xep.map((c, i) => ({ day_id: "d1", club_id: c.id, rank: i + 1 })),
      medal: xep.slice(0, 3).map((c, i) => ({ day_id: "d1", club_id: c.id, medal: ["GOLD", "SILVER", "BRONZE"][i], is_default: true })),
      club_demand: CLB.map((c, i) => ({ club_id: c.id, chosen: 20 + i * 4, capacity: c.type === "FREE" ? null : 30 })),
      challenge: [], attempt: [],
    },
    rpc: { xem_truoc_clb: XEM_TRUOC, viec_ban_can_su: [] },
  };
}

it("đăng ký", async () => {
  for (const [ten, buoc] of [["dk_chon", undefined], ["dk_xep", { kieu: "xep", ngay: 0 }], ["dk_xem", undefined]] as const) {
    (globalThis as { __buoc?: unknown }).__buoc = buoc;
    datRest(bangDangKy(ten === "dk_xem")); // LG11: phiếu đã nộp mở ra là thấy phiếu
    expect(await ve(ten, vaoTrang(Home as never))).toContain("Đăng ký");
  }
  (globalThis as { __buoc?: unknown }).__buoc = undefined;
});

it("trang chủ sau công bố", async () => {
  datRest(restGia({ phase: "APPEAL", cho: [{ day: "d1", club: "c1" }, { day: "d2", club: null }], loiMoi: true, thongBao: 3, tenClb: { c1: DAI } }));
  await ve("home_sau", vaoTrang(Home as never));
  // LB4: em có vai trò trong ban cán sự, để đếm lần bấm từ trang chủ.
  const ban = restGia({ phase: "APPEAL", cho: [{ day: "d1", club: "c1" }] });
  const vaiTro = { ok: true, data: [{ club_id: "c1", club_name: DAI }], errors: [] };
  datRest({ select: ban.select, rpc: (t: string, a?: Record<string, unknown>) => (t === "viec_ban_can_su" ? Promise.resolve(vaiTro) : ban.rpc(t, a ?? {})) } as never);
  await ve("home_ban", vaoTrang(Home as never));
  datRest(restGia({ phase: "CLOSED" }));
  await ve("home_dong", vaoTrang(Home as never));
  datRest({ select: { organization: [ORG] } });
  await ve("home_trong", vaoTrang(Home as never));
});
