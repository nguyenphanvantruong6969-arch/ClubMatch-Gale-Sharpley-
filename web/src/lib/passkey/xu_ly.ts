/**
 * PK1: nghiệp vụ passkey, không đụng cookie hay yêu cầu (mọi thứ truyền vào). Người gọi (phien.ts) đã kiểm phiên; mọi ghi đi
 * qua hàm app.pk_* bằng vai máy chủ. Chữ ký do `@simplewebauthn/server` kiểm.
 */
import {
  generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse,
  type AuthenticationResponseJSON, type AuthenticatorTransportFuture, type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON, type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { SqlDichVu } from "../db/admin";
import type { Kq } from "../db/rest";
import { ghiSuKien, type SuKienBaoMat } from "../bao_mat/nhat_ky_bao_mat";
import { bamMaDuPhong, chuanMa, sha256Hex, taoMaDuPhong, taoMotMa } from "./bi_mat";

export interface NguCanh {
  uid: string;
  email: string;
  /** SHA-256 hex của bằng chứng ứng với phiên đang dùng. */
  phien: string;
  /** SHA-256 hex của token phiên (trùng `token` trong danh sách phiên), để đóng phiên thì bỏ được bản ghi. */
  tokenBam: string;
  sql: SqlDichVu;
  rp: { rpID: string; origin: string; ten: string };
}

export interface KhoaLuu {
  id: string; ten: string; loai: "thiet_bi" | "dong_bo"; tao_luc: string; dung_luc: string | null;
  credential_id: string; transports: AuthenticatorTransportFuture[]; public_key: string; counter: number;
}
export interface TrangThai { can_bo: boolean; bat_buoc?: boolean; da_xac_nhan: boolean; da_nhap_ma?: boolean; so_ma_con: number; khoa: KhoaLuu[] }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const that = (code: string): Kq<never> => ({ ok: false, data: null, errors: [{ code, params: {} }] });
const xong = <T>(data: T): Kq<T> => ({ ok: true, data, errors: [] });

/** Một lời gọi hàm app.pk_*. Lỗi CSDL không lộ chi tiết. */
async function goi<T>(c: NguCanh, ham: string, ...tham: unknown[]): Promise<Kq<T>> {
  const giu = tham.map((_, i) => `$${i + 1}`).join(", ");
  try {
    const [r] = await c.sql<{ kq: Kq<T> }>(`select app.${ham}(${giu}) as kq`, tham);
    return r?.kq ?? that("loi_chung");
  } catch {
    return that("khong_ket_noi");
  }
}

/** Sau mỗi lần ghi bằng chứng: gắn nó với phiên. Lỗi ở đây không mở thêm quyền (phiên đóng thì cookie cũng hết dùng được). */
async function ganPhien<T>(c: NguCanh, r: Kq<T>): Promise<Kq<T>> {
  if (r.ok) await goi(c, "pk_gan_phien", c.uid, c.phien, c.tokenBam);
  return r;
}

const TU_CHOI = new Set(["pk_can_xac_nhan", "khong_du_quyen", "pk_ngoai_truong", "pk_khong_tu_cap"]);

/** ASVS 16.3: mỗi lần thêm, gỡ, xác nhận, dùng mã đều vào nhật ký sự kiện (không khoá, không mã, không lời thách). */
function ghi<T>(c: NguCanh, suKien: SuKienBaoMat, r: Kq<T>, duong = "/passkey"): Kq<T> {
  const lyDo = r.ok ? undefined : r.errors[0]?.code;
  ghiSuKien(suKien, r.ok ? "thanh_cong" : TU_CHOI.has(lyDo ?? "") ? "tu_choi" : "that_bai", { uid: c.uid, lyDo, duong });
  return r;
}

export const docTrangThai = (c: NguCanh): Promise<Kq<TrangThai>> => goi<TrangThai>(c, "pk_trang_thai", c.uid, c.phien);

/** Tên khoá: bỏ ký tự điều khiển, tối đa 60 ký tự. */
export function chuanTen(ten: unknown): string | null {
  const s = typeof ten === "string" ? ten.replace(/[\p{Cc}\p{Cf}]/gu, "").trim() : "";
  return s && [...s].length <= 60 ? s : null;
}

export async function batDauDangKy(c: NguCanh): Promise<Kq<PublicKeyCredentialCreationOptionsJSON>> {
  const t = await docTrangThai(c);
  if (!t.ok || !t.data) return t as Kq<never>;
  // Học sinh, phụ huynh không dùng bước hai: không nhận khoá của họ.
  if (!t.data.can_bo) return that("khong_du_quyen");
  if (t.data.khoa.length && !t.data.da_xac_nhan) return that("pk_can_xac_nhan");
  const options = await generateRegistrationOptions({
    rpName: c.rp.ten,
    rpID: c.rp.rpID,
    userName: c.email || c.uid,
    userID: new TextEncoder().encode(c.uid),
    attestationType: "none",
    excludeCredentials: t.data.khoa.map((k) => ({ id: k.credential_id, transports: k.transports })),
    authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
  });
  const l = await goi(c, "pk_tao_thach", c.uid, c.phien, "dang_ky", options.challenge);
  return l.ok ? xong(options) : (l as Kq<never>);
}

export async function hoanTatDangKy(c: NguCanh, traLoi: RegistrationResponseJSON, ten: unknown): Promise<Kq<null>> {
  return ghi(c, "them_passkey", await themKhoa(c, traLoi, ten));
}

async function themKhoa(c: NguCanh, traLoi: RegistrationResponseJSON, ten: unknown): Promise<Kq<null>> {
  const tenChuan = chuanTen(ten);
  if (!tenChuan) return that("pk_ten_khoa");
  const thach = await goi<string>(c, "pk_dung_thach", c.uid, c.phien, "dang_ky");
  if (!thach.ok || !thach.data) return thach as Kq<never>;
  let kq: Awaited<ReturnType<typeof verifyRegistrationResponse>>;
  try {
    kq = await verifyRegistrationResponse({
      response: traLoi, expectedChallenge: thach.data, expectedOrigin: c.rp.origin, expectedRPID: c.rp.rpID,
      requireUserVerification: true,
    });
  } catch {
    return that("pk_khong_xac_nhan_duoc");
  }
  if (!kq.verified) return that("pk_khong_xac_nhan_duoc");
  const { credential, credentialDeviceType } = kq.registrationInfo;
  return ganPhien(c, await goi<null>(c, "pk_them_khoa", c.uid, c.phien, credential.id, Buffer.from(credential.publicKey).toString("base64url"),
    credential.counter, credentialDeviceType === "multiDevice" ? "dong_bo" : "thiet_bi", credential.transports ?? [], tenChuan));
}

export async function batDauXacNhan(c: NguCanh): Promise<Kq<PublicKeyCredentialRequestOptionsJSON>> {
  const t = await docTrangThai(c);
  if (!t.ok || !t.data) return t as Kq<never>;
  if (!t.data.khoa.length) return that("pk_chua_co_khoa");
  const options = await generateAuthenticationOptions({
    rpID: c.rp.rpID,
    allowCredentials: t.data.khoa.map((k) => ({ id: k.credential_id, transports: k.transports })),
    userVerification: "required",
  });
  const l = await goi(c, "pk_tao_thach", c.uid, c.phien, "xac_nhan", options.challenge);
  return l.ok ? xong(options) : (l as Kq<never>);
}

export async function hoanTatXacNhan(c: NguCanh, traLoi: AuthenticationResponseJSON): Promise<Kq<null>> {
  return ghi(c, "xac_nhan_passkey", await xacNhanKhoa(c, traLoi));
}

async function xacNhanKhoa(c: NguCanh, traLoi: AuthenticationResponseJSON): Promise<Kq<null>> {
  const thach = await goi<string>(c, "pk_dung_thach", c.uid, c.phien, "xac_nhan");
  if (!thach.ok || !thach.data) return thach as Kq<never>;
  const t = await docTrangThai(c);
  if (!t.ok || !t.data) return t as Kq<never>;
  const k = t.data.khoa.find((x) => x.credential_id === traLoi?.id);
  if (!k) return that("pk_khong_xac_nhan_duoc");
  let dem: number;
  try {
    const kq = await verifyAuthenticationResponse({
      response: traLoi, expectedChallenge: thach.data, expectedOrigin: c.rp.origin, expectedRPID: c.rp.rpID,
      requireUserVerification: true,
      credential: { id: k.credential_id, publicKey: new Uint8Array(Buffer.from(k.public_key, "base64url")), counter: k.counter, transports: k.transports },
    });
    if (!kq.verified) return that("pk_khong_xac_nhan_duoc");
    dem = kq.authenticationInfo.newCounter;
  } catch {
    return that("pk_khong_xac_nhan_duoc");
  }
  return ganPhien(c, await goi<null>(c, "pk_xac_nhan", c.uid, c.phien, k.credential_id, k.counter, dem));
}

export function doiTen(c: NguCanh, id: string, ten: unknown): Promise<Kq<null>> {
  const tenChuan = chuanTen(ten);
  if (!tenChuan) return Promise.resolve(that("pk_ten_khoa"));
  return UUID.test(id) ? goi<null>(c, "pk_doi_ten", c.uid, c.phien, id, tenChuan) : Promise.resolve(that("du_lieu_sai"));
}

export async function goKhoa(c: NguCanh, id: string): Promise<Kq<null>> {
  return ghi(c, "go_passkey", UUID.test(id) ? await goi<null>(c, "pk_go_khoa", c.uid, c.phien, id) : that("du_lieu_sai"));
}

/** Mã mới thay mã cũ; bản rõ chỉ trả đúng một lần, CSDL giữ băm. */
export async function taoMa(c: NguCanh): Promise<Kq<string[]>> {
  const ma = taoMaDuPhong();
  const r = await goi<null>(c, "pk_tao_ma", c.uid, c.phien, ma.map((m) => bamMaDuPhong(c.uid, chuanMa(m)!)));
  return r.ok ? xong(ma) : (r as Kq<never>);
}

export async function dungMa(c: NguCanh, ma: unknown): Promise<Kq<null>> {
  const m = typeof ma === "string" ? chuanMa(ma) : null;
  // Mã sai dạng cũng tính một lần thử ở SQL, để không dò được dạng mã miễn phí.
  return ghi(c, "dung_ma_khoi_phuc",
    await ganPhien(c, await goi<null>(c, "pk_dung_ma", c.uid, c.phien, m ? bamMaDuPhong(c.uid, m) : "00".repeat(32))));
}

/** Mã đăng ký do quản trị của trường cấp: chỉ mở đường thêm passkey đầu tiên ở phiên này. Sai dạng cũng tính một lần thử. */
export async function dungMaDangKy(c: NguCanh, ma: unknown): Promise<Kq<null>> {
  const m = typeof ma === "string" ? chuanMa(ma) : null;
  return ghi(c, "dung_ma_dang_ky", await goi<null>(c, "pk_dung_ma_dang_ky", c.uid, c.phien, m ? bamMaDuPhong(c.uid, m) : "00".repeat(32)));
}

const DUONG_TRUONG = "/a/[org]/passkey";
export const MUC = ["tat", "quan_tri", "can_bo"] as const;
export type Muc = (typeof MUC)[number];
export interface NguoiTruong { id: string; ten: string; email: string; quan_tri: boolean; toi: boolean; so_khoa: number; ma_het_luc: string | null }
export interface TrangTruong { bat: boolean; pham_vi: "quan_tri" | "can_bo"; nguoi: NguoiTruong[] }

/** Quyền (quản trị của đúng trường, phiên đã xác nhận bằng passkey) do hàm SQL kiểm, ở cả ba lời gọi dưới đây. */
export const docTruong = (c: NguCanh, org: string): Promise<Kq<TrangTruong>> =>
  UUID.test(org) ? goi<TrangTruong>(c, "pk_doc_truong", c.uid, c.phien, org) : Promise.resolve(that("du_lieu_sai"));

export async function batTruong(c: NguCanh, org: string, muc: unknown): Promise<Kq<null>> {
  if (!UUID.test(org) || !MUC.includes(muc as Muc)) return that("du_lieu_sai");
  return ghi(c, "doi_buoc_hai_truong", await goi<null>(c, "pk_bat_truong", c.uid, c.phien, org, muc !== "tat", muc === "quan_tri" ? "quan_tri" : "can_bo"), DUONG_TRUONG);
}

/** Trả mã đăng ký đúng một lần; CSDL giữ băm gắn với người nhận. `datLai` thì bỏ mọi passkey cũ của người đó trước. */
export async function capMa(c: NguCanh, org: string, nguoi: string, datLai: boolean): Promise<Kq<string>> {
  if (!UUID.test(org) || !UUID.test(nguoi)) return that("du_lieu_sai");
  const ma = taoMotMa();
  const r = ghi(c, datLai ? "dat_lai_passkey" : "cap_ma_passkey",
    await goi<null>(c, "pk_cap_ma", c.uid, c.phien, org, nguoi, bamMaDuPhong(nguoi.toLowerCase(), chuanMa(ma)!), datLai), DUONG_TRUONG);
  return r.ok ? xong(ma) : (r as Kq<never>);
}

export const dongPhien = (c: NguCanh, token: string): Promise<Kq<null>> => goi<null>(c, "pk_dong_phien", c.uid, sha256Hex(token));
export const dongPhienKhac = (c: NguCanh): Promise<Kq<null>> => goi<null>(c, "pk_dong_phien_khac", c.uid, c.phien);

export const xoaBangChung = (c: NguCanh): Promise<Kq<null>> => goi<null>(c, "pk_xoa_bang_chung", c.uid, c.phien);
