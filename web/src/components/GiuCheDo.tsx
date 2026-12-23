"use client";

import { useLayoutEffect } from "react";
import { apCheDo, docCheDo } from "@/lib/giao_dien/che_do";

/**
 * PX26: giữ giao diện Sáng / Đêm khi đổi ngôn ngữ. Đổi ngôn ngữ thì React dựng lại <html> theo bản máy chủ đã vẽ, mà bản đó có thể
 * được tải sẵn TRƯỚC khi người dùng đổi giao diện. Cookie trong trình duyệt mới là lựa chọn hiện tại, nên đặt lại theo cookie trước
 * khi trang được vẽ ra (không nháy). Không có danh sách phụ thuộc: layout vẽ lại lúc nào thì soát lúc đó.
 */
export default function GiuCheDo() {
  useLayoutEffect(() => apCheDo(docCheDo(document.cookie)));
  return null;
}
