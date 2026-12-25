"use client";

import { useEffect } from "react";
import { CHO_TOI_DA, seChuyenTrang } from "@/lib/giao_dien/dang_mo";

/** PX28: đánh dấu liên kết đang mở (`data-dang-mo`, kiểu ở bam.css). Không vẽ gì, không chặn gì. */
export default function DangMo() {
  useEffect(() => {
    let dangMo: HTMLElement | null = null;
    let nhip = 0;
    const bo = () => { clearInterval(nhip); dangMo?.removeAttribute("data-dang-mo"); dangMo = null; };
    const bam = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      const phimPhu = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
      if (!seChuyenTrang({ nut: e.button, phimPhu, dich: a.href, target: a.target, taiVe: a.hasAttribute("download") }, location.href)) return;
      bo();
      dangMo = a;
      a.setAttribute("data-dang-mo", "");
      const [tu, luc] = [location.href, Date.now()];
      nhip = window.setInterval(() => { if (location.href !== tu || Date.now() - luc > CHO_TOI_DA) bo(); }, 100);
    };
    // Biểu mẫu lọc / tìm (GET) cũng đưa sang trang mới: giữ dấu trên nút vừa bấm.
    const gui = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement;
      if (e.defaultPrevented || f.method !== "get" || !(e.submitter instanceof HTMLElement)) return;
      bo();
      dangMo = e.submitter;
      dangMo.setAttribute("data-dang-mo", "");
      nhip = window.setTimeout(bo, CHO_TOI_DA);
    };
    document.addEventListener("click", bam);
    document.addEventListener("submit", gui);
    window.addEventListener("pageshow", bo); // quay lại bằng nút Back: trang cũ được giữ nguyên, phải bỏ dấu
    return () => { bo(); document.removeEventListener("click", bam); document.removeEventListener("submit", gui); window.removeEventListener("pageshow", bo); };
  }, []);
  return null;
}
