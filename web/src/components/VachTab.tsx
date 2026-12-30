"use client";

import { useLayoutEffect, useRef } from "react";
import { TONG_MS, khungTruot, type Mep } from "@/lib/giao_dien/vach_tab";

/** Nhớ lần trượt gần nhất của từng thanh (theo số thứ tự tab), kể cả khi trang mới dựng lại thanh hoặc nạp lại cả trang. */
type Nho = { tu: number; den: number; luc: number };
const HAN_NHO_MS = 10_000;

/**
 * NM13: vạch mực dưới tab đang xem, trượt sang tab mới ngay khi bấm (đầu đi trước, đuôi theo sau).
 * Chỉ đổi `clip-path` nên không xê dịch bố cục. Không có script thì tab đang xem vẫn có nền riêng.
 * Nhớ số thứ tự chứ không nhớ điểm ảnh: tab đang xem in đậm nên rộng khác lúc chưa chọn.
 */
export default function VachTab({ doc: dung = false }: { doc?: boolean }) {
  const vach = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const v = vach.current, thanh = v?.parentElement;
    if (!v || !thanh) return;
    const tab = [...thanh.querySelectorAll<HTMLElement>("a, button")];
    const chon = tab.findIndex((a) => a.hasAttribute("aria-current"));
    if (chon < 0 || !tab[chon].offsetWidth) return;
    const vien = thanh.classList.contains("portal-tabs"); // thanh cổng trượt cả viên thuốc, nơi khác trượt một vạch
    delete thanh.dataset.dangTruot;
    const khoa = `vach:${thanh.getAttribute("aria-label")}`;
    const mep = (i: number): Mep => dung ? [tab[i].offsetTop, tab[i].offsetTop + tab[i].offsetHeight] : [tab[i].offsetLeft, tab[i].offsetLeft + tab[i].offsetWidth];
    // Thanh cuộn ngang (tab chọn ngày) dài hơn khung nhìn thấy, nên vạch lấy theo bề dài cuộn.
    if (dung) v.style.blockSize = `${thanh.scrollHeight}px`; else v.style.inlineSize = `${thanh.scrollWidth}px`;
    const cat = ([t, p]: Mep) => dung ? `inset(${t}px 0 ${thanh.scrollHeight - p}px 0)` : `inset(0 ${thanh.scrollWidth - p}px 0 ${t}px${vien ? " round 999px" : ""})`;
    const nhoLai = (): Nho | null => { try { return JSON.parse(sessionStorage.getItem(khoa) ?? "null"); } catch { return null; } };
    const ghi = (n: Nho) => { try { sessionStorage.setItem(khoa, JSON.stringify(n)); } catch { /* chế độ riêng tư */ } };
    const dat = (i: number) => {
      if (vien) { v.style.insetBlockStart = `${tab[i].offsetTop}px`; v.style.blockSize = `${tab[i].offsetHeight}px`; }
      else if (!dung) v.style.insetBlockStart = `${tab[i].offsetTop + tab[i].offsetHeight - v.offsetHeight}px`;
      v.style.clipPath = cat(mep(i));
    };
    const truot = (tu: number, den: number, daQua: number) => {
      if (!tab[tu] || tu === den || daQua >= TONG_MS || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      v.getAnimations?.().forEach((x) => x.cancel());
      const anim = v.animate?.(khungTruot(mep(tu), mep(den)).map((k) => ({ clipPath: cat(k) })), { duration: TONG_MS });
      if (!anim) return;
      anim.currentTime = daQua;
      if (!vien) return;
      thanh.dataset.dangTruot = "1";
      // Trang mới chưa về thì giữ viên thuốc ở chỗ mới, không nháy ngược về tab cũ.
      anim.onfinish = () => { if (tab[den].hasAttribute("aria-current")) delete thanh.dataset.dangTruot; };
    };

    dat(chon);
    let hienTai = chon;
    const cu = nhoLai(), tuoi = cu ? Date.now() - cu.luc : Infinity;
    if (cu && tuoi < HAN_NHO_MS && cu.den === chon) truot(cu.tu, chon, tuoi);
    else {
      if (cu && tuoi < HAN_NHO_MS) truot(cu.den, chon, 0);
      ghi({ tu: cu && tuoi < HAN_NHO_MS ? cu.den : chon, den: chon, luc: Date.now() });
    }

    const bam = (e: MouseEvent) => {
      const moi = tab.indexOf((e.target as Element).closest("a, button") as HTMLElement);
      if (moi < 0 || moi === hienTai || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      truot(hienTai, moi, 0);
      dat(moi);
      ghi({ tu: hienTai, den: moi, luc: Date.now() });
      hienTai = moi;
    };
    const doiCo = () => dat(hienTai);
    thanh.addEventListener("click", bam, true);
    // Đổi cỡ cửa sổ hoặc gấp thanh bên đều làm mục đổi chỗ.
    const coDoi = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(doiCo);
    coDoi?.observe(thanh);
    return () => { thanh.removeEventListener("click", bam, true); coDoi?.disconnect(); };
  });
  return <span ref={vach} className={dung ? "vach-tab vach-doc" : "vach-tab"} aria-hidden="true" />;
}
