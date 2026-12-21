// C6: cấu hình PostHog cho TRÌNH DUYỆT (thuần, không đụng `window`, để test gọi thẳng).
// Học sinh là trẻ vị thành niên, nên mặc định là RIÊNG TƯ TỐI ĐA: không cookie, không localStorage, không hồ sơ người,
// không ghi lại phiên, không tự bắt cú nhấp, không gửi chữ trên trang, bỏ chuỗi truy vấn và thông điệp lỗi trước khi gửi.
// Chỉ bật khi CẢ khoá dự án lẫn máy chủ PostHog được đặt (NEXT_PUBLIC_POSTHOG_KEY, NEXT_PUBLIC_POSTHOG_HOST).

export const KHOA_HOP_LE = /^phc_[A-Za-z0-9]{20,64}$/;
const MAY_CHU_HOP_LE = /^https:\/\/[a-z0-9.-]+(:\d+)?$/;

// Các thuộc tính chứa một địa chỉ đầy đủ: chỉ giữ gốc + đường dẫn.
const THUOC_TINH_URL = [
  "$current_url", "$referrer", "$initial_referrer", "$initial_current_url", "$prev_pageview_url", "$session_entry_url",
];

export type SuKien = { event?: string; properties?: Record<string, unknown> } & Record<string, unknown>;

/** Bỏ `?…` và `#…` khỏi một địa chỉ (mã mời, mã đăng nhập, bộ lọc có thể nằm ở đó). */
export function boTruyVan(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const i = v.search(/[?#]/);
  return i < 0 ? v : v.slice(0, i);
}

/** before_send: làm sạch MỌI sự kiện trước khi rời trình duyệt. Trả null để huỷ sự kiện lạ. */
export function locSuKien(sk: SuKien | null): SuKien | null {
  if (!sk || typeof sk !== "object") return null;
  const p = { ...(sk.properties ?? {}) };
  for (const k of THUOC_TINH_URL) if (k in p) p[k] = boTruyVan(p[k]);
  for (const k of ["$search_engine", "$referring_domain", "$initial_referring_domain", "$el_text", "$elements_chain"]) delete p[k];
  for (const k of Object.keys(p)) if (k.startsWith("utm_") || k.startsWith("$initial_utm_")) delete p[k];
  if (sk.event === "$exception" && Array.isArray(p.$exception_list)) {
    // Thông điệp lỗi có thể chứa dữ liệu người dùng: chỉ giữ loại lỗi và khung ngăn xếp.
    p.$exception_list = p.$exception_list.map((e) => (e && typeof e === "object" ? { ...e, value: "" } : e));
    delete p.$exception_message;
  }
  return { ...sk, properties: p };
}

export type CauHinhPostHog = { khoa: string; tuyChon: Record<string, unknown> };

/** Trả cấu hình để `posthog.init(khoa, tuyChon)`, hoặc null nếu chưa cấu hình / giá trị sai (khi đó không tải gì). */
export function cauHinhPostHog(khoa?: string, mayChu?: string, moiTruong?: string): CauHinhPostHog | null {
  if (!khoa || !KHOA_HOP_LE.test(khoa) || !mayChu) return null;
  const host = mayChu.replace(/\/+$/, "");
  if (!MAY_CHU_HOP_LE.test(host)) return null;
  const env = moiTruong && /^[a-z]{1,20}$/.test(moiTruong) ? moiTruong : "development";
  return {
    khoa,
    tuyChon: {
      api_host: host,
      defaults: "2026-01-30",
      cookieless_mode: "always",
      persistence: "memory",
      disable_persistence: true,
      person_profiles: "never",
      autocapture: false,
      rageclick: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      enable_heatmaps: false,
      capture_performance: false,
      capture_pageview: "history_change",
      capture_pageleave: "if_capture_pageview",
      capture_exceptions: true,
      disable_session_recording: true,
      mask_all_text: true,
      mask_all_element_attributes: true,
      disable_surveys: true,
      disable_product_tours: true,
      disable_conversations: true,
      disable_web_experiments: true,
      advanced_disable_flags: true,
      save_referrer: false,
      before_send: locSuKien,
      // Gói miễn phí chỉ có một dự án: tách test / production bằng thuộc tính này.
      loaded: (ph: { register: (p: Record<string, unknown>) => void }) => ph.register({ environment: env }),
    },
  };
}

/**
 * PX1: tín hiệu "không theo dõi" của trình duyệt (Global Privacy Control, Do Not Track) được coi là TỪ CHỐI:
 * khi đó không tải PostHog. Mặc định (không có tín hiệu) vẫn là chế độ riêng tư tối đa ở `cauHinhPostHog`.
 */
export function duocPhepPhanTich(nav: { globalPrivacyControl?: boolean; doNotTrack?: string | null } | undefined | null): boolean {
  if (!nav) return true;
  if (nav.globalPrivacyControl === true) return false;
  return nav.doNotTrack !== "1" && nav.doNotTrack !== "yes";
}
