"use client";

import { useEffect } from "react";

/**
 * BT9: còn việc máy chủ chưa nhận mà rời trang thì hỏi lại, để không ai đi mà tưởng đã gửi.
 * - Đóng, tải lại, sang web khác: trình duyệt tự hỏi (`beforeunload`; Safari trên iPhone không hỗ trợ).
 * - Bấm liên kết trong app (chuyển trang không nạp lại nên trình duyệt không hỏi): hỏi bằng `loiHoi`.
 * Đổi VI / EN giữ nguyên trang đang mở (NN1) nên không hỏi. Nút Quay lại của trình duyệt chưa bắt được.
 */
export function useCanhRoiTrang(bat: boolean, loiHoi: string) {
  useEffect(() => {
    if (!bat) return;
    const dongTrang = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    const bamLienKet = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // mở thẻ mới thì trang này còn nguyên
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.closest(".lang-switch")) return;
      const dich = new URL(a.href, location.href);
      // Web khác và `mailto:`: để trình duyệt lo. Tệp ở /api và chỗ khác trong cùng trang: không rời trang.
      if (dich.origin !== location.origin || dich.pathname.startsWith("/api/") || (dich.pathname === location.pathname && dich.search === location.search)) return;
      if (!window.confirm(loiHoi)) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", dongTrang);
    document.addEventListener("click", bamLienKet, true);
    return () => { window.removeEventListener("beforeunload", dongTrang); document.removeEventListener("click", bamLienKet, true); };
  }, [bat, loiHoi]);
}
