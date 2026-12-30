"use client";

import { useEffect } from "react";
import { mocMoi } from "@/lib/giao_dien/moc_moi";

const RA = "cubic-bezier(0.23, 1, 0.32, 1)";

const vong = (el: Element, mau: string, cham = 0) =>
  el.animate?.([{ boxShadow: `0 0 0 0 color-mix(in srgb, ${mau} 45%, transparent)` }, { boxShadow: `0 0 0 8px color-mix(in srgb, ${mau} 0%, transparent)` }], { duration: 300, delay: cham, easing: RA });

/** Mốc vừa xong: đoạn nối được tô dần, dấu tích lớn lên rồi toả một vòng. Không pháo giấy, không nảy quá đà. */
function mung(buoc: Element, i: number) {
  const moc = buoc.querySelector(".moc");
  if (!moc) return;
  const cham = i * 120;
  const doc = buoc.matches(".phase-step") && getComputedStyle(buoc, "::after").inlineSize === "2px";
  if (buoc.matches(".phase-step:not(:last-child)")) {
    buoc.animate?.([{ transform: doc ? "scaleY(0)" : "scaleX(0)", transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], { duration: 300, delay: cham + 150, easing: RA, fill: "backwards", pseudoElement: "::after" });
  }
  moc.animate?.([{ transform: "scale(0.6)", opacity: 0.4 }, { transform: "scale(1)", opacity: 1 }], { duration: 250, delay: cham, easing: RA, fill: "backwards" });
  vong(moc, "var(--ok)", cham + 200);
}

/** NM14: phản hồi vui cho cả trang. Một chỗ nghe cho mọi nút và mọi thanh tiến độ, không sửa từng thành phần. */
export default function PhanHoiVui() {
  useEffect(() => {
    const dung = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bam = (e: MouseEvent) => {
      const nut = (e.target as Element).closest?.("button, .btn, [role='button']");
      if (nut && !dung() && !nut.matches(":disabled, [aria-disabled='true'], .rank-handle")) vong(nut, "var(--action)");
    };
    let hen = 0;
    const soat = () => {
      hen = 0;
      document.querySelectorAll(".phase-bar, .vach-buoc").forEach((thanh) => {
        if (!thanh.getClientRects().length || thanh.closest(".khung-cho")) return;
        const buoc = [...thanh.children];
        const xong = buoc.filter((b) => b.getAttribute("data-state") === "done").length;
        const khoa = `moc:${location.pathname}:${thanh.getAttribute("aria-label") ?? "buoc"}`;
        let truoc: number | null = null;
        try { const v = sessionStorage.getItem(khoa); truoc = v === null ? null : Number(v); sessionStorage.setItem(khoa, String(xong)); } catch { return; }
        if (!dung()) mocMoi(truoc, xong).forEach((i, thu) => mung(buoc[i], thu));
      });
    };
    const lich = () => { hen ||= requestAnimationFrame(soat); };
    const theoDoi = new MutationObserver(lich);
    theoDoi.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-state"] });
    document.addEventListener("click", bam, true);
    lich();
    return () => { theoDoi.disconnect(); document.removeEventListener("click", bam, true); cancelAnimationFrame(hen); };
  }, []);
  return null;
}
