"use server";
import { layPhien } from "@/lib/auth/phien";
import type { Kq } from "@/lib/db/rest";
import { endpointHopLe } from "@/lib/thong_bao/push_khach";
import { loiDauVao } from "@/lib/bao_mat/loi_dau_vao";

const DUONG = "/notifications";

const BASE64URL = /^[A-Za-z0-9_=-]{8,200}$/;

/** NF3: lưu máy này để nhận thông báo đẩy (SQL kiểm lại mọi trường). */
export async function luuPushAction(dk: { endpoint: string; p256dh: string; auth: string }): Promise<Kq<{ so_may: number }>> {
  const loi = (code: string): Kq<{ so_may: number }> => ({ ok: false, data: null, errors: [{ code, params: {} }] });
  if (!dk || !endpointHopLe(dk.endpoint)
      || !BASE64URL.test(dk.p256dh ?? "") || !BASE64URL.test(dk.auth ?? "")) return loi("du_lieu_sai");
  const p = await layPhien();
  if ("loi" in p) return loi(p.loi === "canDangNhap" ? "khong_dang_nhap" : "chua_cau_hinh");
  return p.rest.rpc<{ so_may: number }>("luu_push", { p_endpoint: dk.endpoint, p_p256dh: dk.p256dh, p_auth: dk.auth });
}

/** NF3: tắt thông báo đẩy trên máy này. */
export async function xoaPushAction(endpoint: string): Promise<Kq<{ da_xoa: number }>> {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return { ok: false, data: null, errors: [loiDauVao(DUONG, "du_lieu_sai")] };
  const p = await layPhien();
  if ("loi" in p) return { ok: false, data: null, errors: [{ code: "khong_dang_nhap", params: {} }] };
  return p.rest.rpc<{ da_xoa: number }>("xoa_push", { p_endpoint: endpoint });
}
