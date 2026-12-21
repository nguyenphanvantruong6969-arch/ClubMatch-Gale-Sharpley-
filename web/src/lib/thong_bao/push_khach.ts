/** NF3: phần chạy ở trình duyệt của thông báo đẩy, tách hàm thuần để test. */
export type TrangThaiDay = "dang_kiem" | "khong_ho_tro" | "can_cai_ios" | "bi_chan" | "chua_bat" | "da_bat" | "chua_cau_hinh";

/** Khoá công khai VAPID (base64url) -> mảng byte cho pushManager.subscribe. */
export function khoaSangByte(b64: string): Uint8Array {
  const dem = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + dem).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/**
 * Trạng thái ban đầu theo khả năng của trình duyệt. iPhone / iPad chỉ nhận thông báo đẩy khi trang đã được thêm vào Màn hình
 * chính (chạy dạng ứng dụng, `standalone`).
 */
export function trangThaiDau(m: {
  coKhoa: boolean; coSw: boolean; coPush: boolean; quyen: string | null; ios: boolean; standalone: boolean;
}): TrangThaiDay {
  if (!m.coKhoa) return "chua_cau_hinh";
  if (m.ios && !m.standalone) return "can_cai_ios";
  if (!m.coSw || !m.coPush || m.quyen === null) return "khong_ho_tro";
  if (m.quyen === "denied") return "bi_chan";
  return "chua_bat";
}

/** Chỉ nhận endpoint của các dịch vụ đẩy của trình duyệt (Chrome / Edge / Firefox / Safari), để máy chủ không gửi tới địa chỉ bất kỳ. */
const MAY_CHU_DAY = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/,
  /^web\.push\.apple\.com$/, /^[a-z0-9.-]+\.push\.apple\.com$/];
export function endpointHopLe(endpoint: string): boolean {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  let u: URL;
  try {
    u = new URL(endpoint);
  } catch {
    return false;
  }
  return u.protocol === "https:" && u.port === "" && u.username === "" && MAY_CHU_DAY.some((r) => r.test(u.hostname));
}

/** Đăng ký đẩy hiện có dùng đúng khoá công khai đang cấu hình chưa (sau khi đổi khoá VAPID, đăng ký cũ phải làm lại). */
export function cungKhoa(khoaCuaDangKy: ArrayBuffer | null | undefined, khoa: Uint8Array): boolean {
  if (!khoaCuaDangKy) return true; // trình duyệt không cho biết: coi như cùng khoá
  const a = new Uint8Array(khoaCuaDangKy);
  return a.length === khoa.length && a.every((x, i) => x === khoa[i]);
}

/**
 * Máy dùng chung: trước khi đăng xuất, gỡ máy này khỏi tài khoản (để thông báo của người này không hiện cho người sau) rồi huỷ
 * đăng ký. Chỉ cố gắng, tối đa 3 giây; lỗi không chặn việc đăng xuất.
 */
export async function goMayTruocKhiThoat(xoa: (endpoint: string) => Promise<unknown>): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const viec = (async () => {
    const reg = await navigator.serviceWorker.getRegistration("/");
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await xoa(sub.endpoint).catch(() => undefined);
    await sub.unsubscribe().catch(() => false);
  })().catch(() => undefined);
  await Promise.race([viec, new Promise((r) => setTimeout(r, 3000))]);
}
