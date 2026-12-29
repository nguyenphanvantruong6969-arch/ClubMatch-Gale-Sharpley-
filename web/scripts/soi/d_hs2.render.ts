/** GG1 nhóm D: các trang học sinh còn lại (dữ liệu MÔ PHỎNG). */
import { it, vi } from "vitest";
import BanCanSu from "../../src/app/[locale]/s/[org]/ban-can-su/page";
import CauLacBo from "../../src/app/[locale]/s/[org]/cau-lac-bo/page";
import HoSo from "../../src/app/[locale]/s/[org]/ho-so/page";
import KhaoSat from "../../src/app/[locale]/s/[org]/khao-sat/page";
import PhuHuynh from "../../src/app/[locale]/s/[org]/phu-huynh/page";
import SuKien from "../../src/app/[locale]/s/[org]/su-kien/page";
import ThuThach from "../../src/app/[locale]/s/[org]/thu-thach/page";
import LamBai from "../../src/app/[locale]/s/[org]/thu-thach/[id]/page";
import Vong2 from "../../src/app/[locale]/s/[org]/vong-2/page";
import * as F from "../../tests/fixtures/gg1_d";
import { datRest, ve } from "./khung";

type P = (p: never) => unknown;
const trang = (P: P, sp: Record<string, string> = {}, them: Record<string, string> = {}) => () =>
  (P as (p: unknown) => Promise<React.ReactNode>)({ params: Promise.resolve({ org: F.ORG.slug, ...them }), searchParams: Promise.resolve(sp) });
void vi;

it("các trang phụ", async () => {
  const chung = { organization: [F.ORG], term: [{ id: F.KY, name: "Học kỳ 1 năm 2026-2027", phase: "APPEAL", org_id: F.ORG.id }] };
  const ket = F.bangKetQua();
  const canh: [string, P, Record<string, unknown>, Record<string, unknown>?, Record<string, string>?][] = [
    ["ph_hs", PhuHuynh, { phu_huynh_cua_em: F.PHU_HUYNH_EM }],
    ["ph_hs_trong", PhuHuynh, { phu_huynh_cua_em: { ma: [], phu_huynh: [] } }],
    ["hs_ho_so", HoSo, { ho_so_tham_gia_cua_toi: F.HO_SO, su_kien_cua_toi: F.SU_KIEN }],
    ["hs_su_kien", SuKien, { su_kien_cua_toi: F.SU_KIEN }],
    ["hs_vong2", Vong2, { vong2_cua_toi: (a: { p_pham_vi?: string }) => (a.p_pham_vi ? F.DOI_CLB : F.VONG2), vong2_ket_qua_cua_toi: [] }],
    ["hs_khao_sat", KhaoSat, { khao_sat_cua_toi: F.KHAO_SAT }],
    ["hs_ban", BanCanSu, { viec_ban_can_su: [{ club_id: F.CLB[3].id, club_name: F.TEN[3] }], ban_can_su_clb: F.BAN }],
    ["hs_ban_2clb", BanCanSu, { viec_ban_can_su: [2, 3].map((i) => ({ club_id: F.CLB[i].id, club_name: F.TEN[i] })), ban_can_su_clb: F.BAN }],
    ["hs_clb", CauLacBo, { xem_truoc_clb: F.XEM_TRUOC }],
  ];
  for (const [ten, P, rpc] of canh) {
    datRest({ select: { ...chung, ket_qua_cong_bo: ket.select.ket_qua_cong_bo }, rpc });
    await ve(ten, trang(P));
  }
  const tt = F.THU_THACH;
  datRest({ select: { ...chung, challenge: tt, club: F.CLB, attempt: [] } });
  await ve("hs_thu_thach", trang(ThuThach));
  datRest({ select: { ...chung, challenge: [{ ...tt[0], opens_at: "2026-09-01T00:00:00Z" }], club: [{ name: F.TEN[1], term_id: F.KY }], attempt: [], term: [{ phase: "OPEN", org_id: F.ORG.id }] } });
  await ve("hs_lam_bai", trang(LamBai, {}, { id: tt[0].id }));
});
