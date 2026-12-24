/** PX29: khung chờ của từng hình, cạnh trang thật tương ứng. */
import { it } from "vitest";
import DangTai from "../../src/components/trang/DangTai";
import { datDuong, ve } from "./khung";

const M = "00000000-0000-4000-8000-000000000901";
const canh: [string, string, "s" | "t" | "a"][] = [
  ["kc_chon", "/s/thpt-mau", "s"], ["kc_ket_qua", "/s/thpt-mau/ket-qua", "s"], ["kc_hang", "/s/thpt-mau/thu-thach", "s"],
  ["kc_diem_danh", `/t/thpt-mau/diem-danh/${M}`, "t"], ["kc_bang", `/a/thpt-mau/hoc-ky/${M}/tien-do`, "a"],
  ["kc_hai_cot", "/a/thpt-mau", "a"], ["kc_chu", "/s/thpt-mau/khao-sat", "s"],
];
it.each(canh)("%s", async (ten, duong, cong) => {
  datDuong(duong);
  await ve(ten, () => DangTai({ cong }));
});
it("kc_thong_bao", async () => { await ve("kc_thong_bao", () => DangTai({ khoa: "notifications" })); });
