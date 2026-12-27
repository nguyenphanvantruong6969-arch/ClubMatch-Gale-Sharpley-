"use server";
// PK1: xác nhận phiên. Không phụ thuộc PASSKEY_BAT: ai CSDL đang giữ thì luôn có đường đi tiếp.
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import type { Kq } from "@/lib/db/rest";
import { nguCanhXacNhan } from "@/lib/passkey/phien";
import * as pk from "@/lib/passkey/xu_ly";

async function voiNguoi<T>(lam: (c: pk.NguCanh) => Promise<Kq<T>>): Promise<Kq<T>> {
  const c = await nguCanhXacNhan();
  return c ? lam(c) : { ok: false, data: null, errors: [{ code: "khong_dang_nhap", params: {} }] };
}

export async function xacNhanPhienBatDauAction() {
  return voiNguoi(pk.batDauXacNhan);
}
export async function xacNhanPhienHoanTatAction(traLoi: AuthenticationResponseJSON) {
  return voiNguoi((c) => pk.hoanTatXacNhan(c, traLoi));
}
export async function xacNhanPhienBangMaAction(ma: string) {
  return voiNguoi((c) => pk.dungMa(c, ma));
}
// PK1 lô 3: chưa có passkey nào thì mã đăng ký của trường thay cho lần đăng nhập mới; CSDL kiểm mã ở lúc thêm khoá.
export async function nhapMaDangKyAction(ma: string) {
  return voiNguoi((c) => pk.dungMaDangKy(c, ma));
}
export async function themKhoaDauBatDauAction() {
  return voiNguoi(pk.batDauDangKy);
}
export async function themKhoaDauHoanTatAction(traLoi: RegistrationResponseJSON, ten: string) {
  return voiNguoi((c) => pk.hoanTatDangKy(c, traLoi, ten));
}
