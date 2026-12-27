/** BT3: phần thuần của thanh điều hướng trong cổng. Nhận địa chỉ thật, có hoặc không có tiền tố ngôn ngữ. */
import { boNgonNgu } from "@/lib/ngon_ngu/duong";
import { SLUG, UUID } from "./dieu_huong";

export type Cong = { vai: "s" | "t" | "a"; org: string; phan: string[] };

/** Địa chỉ này thuộc cổng nào. Trang công khai hay đường lạ thì null. */
export function congCua(duong: string): Cong | null {
  const [vai, org, ...phan] = boNgonNgu(duong).split("/").filter(Boolean);
  if ((vai !== "s" && vai !== "t" && vai !== "a") || !org || !SLUG.test(org)) return null;
  return { vai, org, phan };
}

export type MucQt = { khoa: string; duong: string; hinh: "tongQuan" | "danhSach" | "hocKy" | "tienDo" | "thanhVien" | "nhatKy" | "thoaThuan" | "passkey"; dang: "page" | "true" | null };
export type NhomQt = { ten: string | null; muc: MucQt[] };

/** Các mục của cổng quản trị theo nhóm. `dang`: "page" = đúng trang này, "true" = đang ở trang con của mục. */
export function nhomQuanTri(cong: Cong, passkey: boolean): NhomQt[] {
  const goc = `/a/${cong.org}`;
  const [dau, term, con] = cong.phan;
  const trongHocKy = dau === "hoc-ky" && !!term && UUID.test(term);
  const muc = (khoa: string, duoi: string, hinh: MucQt["hinh"], dang: MucQt["dang"]): MucQt => ({ khoa, duong: `${goc}${duoi}`, hinh, dang });
  const phanDau = (ten: string): MucQt["dang"] => (dau !== ten ? null : cong.phan.length === 1 ? "page" : "true");
  return [
    { ten: null, muc: [
      muc("qtTongQuan", "", "tongQuan", dau ? null : "page"),
      muc("qtTatCa", "/hoc-ky", "danhSach", phanDau("hoc-ky") === "page" ? "page" : null),
    ] },
    ...(trongHocKy
      ? [{ ten: "qtNhomDangXem", muc: [
          muc("qtHocKy", `/hoc-ky/${term}`, "hocKy", !con ? "page" : con === "tien-do" ? null : "true"),
          muc("qtTienDo", `/hoc-ky/${term}/tien-do`, "tienDo", con === "tien-do" ? "page" : null),
        ] }]
      : []),
    { ten: "qtNhomTruong", muc: [
      muc("qtThanhVien", "/thanh-vien", "thanhVien", phanDau("thanh-vien")),
      muc("qtNhatKy", "/nhat-ky", "nhatKy", phanDau("nhat-ky")),
      muc("qtThoaThuan", "/thoa-thuan-du-lieu", "thoaThuan", phanDau("thoa-thuan-du-lieu")),
      ...(passkey ? [muc("qtPasskey", "/passkey", "passkey", phanDau("passkey"))] : []),
    ] },
  ];
}
