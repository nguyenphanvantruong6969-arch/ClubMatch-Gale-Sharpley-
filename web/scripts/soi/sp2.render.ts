/** SP2: trang đăng ký trường, chưa có đơn, có đơn chưa được duyệt, đang chờ (dữ liệu MÔ PHỎNG). */
import { it } from "vitest";
import DangKyTruong from "../../src/app/[locale]/register-school/page";
import { datRest, ve } from "./khung";

const don = (trang_thai: string, ly_do: string | null) => ({
  id: "00000000-0000-4000-8000-000000000801", ten_truong: "THPT Mẫu", trang_thai, ly_do_tu_choi: ly_do, org_slug: null, created_at: "2026-12-23T03:00:00Z",
});
const vao = () => (DangKyTruong as (p: unknown) => Promise<React.ReactNode>)({ searchParams: Promise.resolve({}) });

it("SP2", async () => {
  datRest({ rpc: { don_dang_ky_cua_toi: [] } });
  await ve("sp2_dk_truong_moi", vao);
  datRest({ rpc: { don_dang_ky_cua_toi: [don("tu_choi", "Chưa xác minh được số điện thoại văn phòng.")] } });
  await ve("sp2_dk_truong_tu_choi", vao);
  datRest({ rpc: { don_dang_ky_cua_toi: [don("cho", null)] } });
  await ve("sp2_dk_truong_cho", vao);
  const nay = new Date().toISOString();
  datRest({ rpc: { don_dang_ky_cua_toi: [don("huy", null), don("huy", null), don("tu_choi", "Chưa xác minh được trường.")].map((d, i) => ({ ...d, id: `${d.id}${i}`, created_at: nay })) } });
  await ve("sp2_dk_truong_het_luot", vao);
});
