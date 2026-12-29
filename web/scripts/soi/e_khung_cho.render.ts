/** PX29, SK1: khung chờ của từng trang, đo cạnh trang thật bằng `node scripts/so-khung-cho.mjs`. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { it } from "vitest";
import SoSanh from "../../src/app/[locale]/a/[org]/so-sanh/page";
import Phieu from "../../src/app/[locale]/s/[org]/phieu/page";
import DangTai from "../../src/components/trang/DangTai";
import { KHUNG } from "../../src/lib/giao_dien/khung_cho";
import { bangKetQua, ORG } from "../../tests/fixtures/gg1_d";
import { CANH, tenTep } from "./canh_khung_cho";
import { datDuong, datRest, ve } from "./khung";

const M = "00000000-0000-4000-8000-000000000901";
it("khung chờ của mọi trang", async () => {
  for (const khoa of Object.keys(KHUNG)) {
    const [c, ...sau] = khoa.split("/");
    const cong = ["s", "t", "a"].includes(c) ? (c as "s" | "t" | "a") : undefined;
    datDuong(cong ? `/${[c, "thpt-mau", ...sau.map((x) => (x === "*" ? M : x))].join("/")}` : "/");
    await ve(tenTep(khoa), () => DangTai(cong ? { cong } : { khoa }));
  }
  const ra = resolve(process.env.SOI_OUT ?? "scripts/soi/out");
  mkdirSync(ra, { recursive: true });
  writeFileSync(join(ra, "khung_cho.json"), JSON.stringify(Object.entries(CANH).map(([k, that]) => [k, tenTep(k), that])));
}, 60_000);

it("hai trang thật chưa có cảnh ở nơi khác", async () => {
  const vao = (P: unknown) => () => (P as (p: unknown) => Promise<never>)({ params: Promise.resolve({ org: ORG.slug }), searchParams: Promise.resolve({}) });
  const kq = bangKetQua({ khongLoiMoi: true });
  const buoi = [{ id: "d1", label: "Thứ Sáu" }, { id: "d2", label: "Thứ Hai" }];
  datRest({ ...kq, rpc: { ...kq.rpc, phieu_giai_trinh: { term: { id: M, name: "Học kỳ 1 năm 2026-2027", phase: "APPEAL" }, pham_vi: "han_che", buoi, phieu: [{ ms: M, ten: "Nguyễn An", ma: "HS100", lop: "10A1", dong: buoi.map((b) => ({ day_id: b.id, club_id: M, club: "Guitar", rank: 1, lines: [] })) }] } } } as never);
  await ve("kc_that_phieu", vao(Phieu));
  const ky = ["Học kỳ 1 năm 2025-2026", "Học kỳ 2 năm 2025-2026", "Học kỳ 1 năm 2026-2027"].map((ten, i) => ({
    term_id: `${M.slice(0, -1)}${i}`, ten, phase: "PUBLISHED", mo_phong: false, run_id: "r", chon_luc: "2026-01-01T00:00:00Z",
    tong: { n: 900, so_em: 310, nv1: 600 + i * 20, top2: 740, tu_do: 50, chua_co: 30, cham_boc_tham: 160 }, phan_hoi: { tra_loi: 120, diem_tb: 2.4 }, khieu_nai: 9 - i,
    theo_clb: ["Guitar", "Cờ vua", "Robotics", "Bóng rổ"].map((t, j) => ({ ten: t, nhu_cau: 30 + j * 4 + i, cho: 30 })),
  }));
  datRest({ select: { organization: [ORG] }, rpc: { so_sanh_hoc_ky: { toi_thieu: 5, ky } } });
  await ve("kc_that_so_sanh", vao(SoSanh));
});
