"use client";

import { Component, use, useEffect, useRef, useTransition } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { diaChiMoi, doiNgonNgu } from "@/lib/ngon_ngu/doi";
import { doiDuong, ngonNguCuaDuong } from "@/lib/ngon_ngu/duong";
import { cuaChu, daHien, dangDoi, taiPhong, xemTruoc } from "@/lib/ngon_ngu/muot";
import { layNeo, traNeo, type Neo } from "@/lib/ngon_ngu/neo_cuon";
import { docNgonNgu } from "@/lib/ngon_ngu/nho";

const THU_TOI_DA = 3;

/** `getSnapshotBeforeUpdate` là chỗ duy nhất React cho đọc trang NGAY TRƯỚC khi chữ đổi; hàm hook không có bước này. */
class NeoCuon extends Component<{ ngonNgu: string }> {
  getSnapshotBeforeUpdate(truoc: { ngonNgu: string }): Neo | null {
    if (truoc.ngonNgu === this.props.ngonNgu) return null;
    document.documentElement.style.setProperty("overflow-anchor", "none");
    return layNeo();
  }
  componentDidUpdate(truoc: { ngonNgu: string }, _tt: unknown, cu: Neo | null) {
    if (truoc.ngonNgu === this.props.ngonNgu) return;
    traNeo(cu);
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.style.removeProperty("overflow-anchor")));
  }
  render() {
    return null;
  }
}

/** NN3: trang của ngôn ngữ mới về trong lúc chữ đang mờ hoặc đang hiện thì đợi hiệu ứng xong. Lượt lấy là một transition, nên trong lúc đợi React giữ nguyên trang cũ. */
function CuaChu({ ngonNgu }: { ngonNgu: string }) {
  const doi = cuaChu(ngonNgu);
  if (doi) use(doi);
  useEffect(() => daHien(ngonNgu), [ngonNgu]);
  return null;
}

/**
 * NN1: một trang, hai ngôn ngữ. Luật duy nhất: địa chỉ nói ngôn ngữ nào thì chữ trên trang theo ngôn ngữ đó. Lệch nhau (vừa bấm VI / EN,
 * vừa quay lại một trang cũ) thì lấy chữ mới bằng `router.refresh()`: React giữ nguyên mọi phần tử và trạng thái, chỉ thay chữ.
 * NN3: mắt không phải đợi lượt lấy đó. Chữ của ngôn ngữ kia đã nằm sẵn trong từng ô, `xemTruoc` hiện nó ra ngay.
 */
export default function GiuNgonNgu() {
  const ngonNgu = useLocale();
  const duong = usePathname();
  const router = useRouter();

  const [dangLay, lay] = useTransition();
  const lan = useRef({ duong: "", n: 0 });

  // Bấm qua lại thật nhanh thì lượt lấy chữ trước có thể về sau: xong mỗi lượt lại soát, còn lệch thì lấy lại (tối đa THU_TOI_DA lượt mỗi địa chỉ).
  useEffect(() => {
    if (dangLay) return;
    if (ngonNguCuaDuong(duong) === ngonNgu) { lan.current = { duong: "", n: 0 }; return; }
    if (lan.current.duong !== duong) lan.current = { duong, n: 0 };
    if (lan.current.n++ < THU_TOI_DA) lay(() => router.refresh());
  }, [duong, ngonNgu, dangLay, router]);

  useEffect(() => {
    // Quay lại / tiến tới một địa chỉ cũ của ngôn ngữ kia: mở trang đó bằng ngôn ngữ đã chọn. Chạy ở pha capture, TRƯỚC Next,
    // và giữ nguyên `history.state` của Next, nên Next đọc luôn địa chỉ mới.
    const lui = () => {
      const chon = docNgonNgu(document.cookie);
      if (chon && chon !== ngonNguCuaDuong(window.location.pathname)) window.history.replaceState(window.history.state, "", diaChiMoi(chon));
    };
    // Trang cũ được trình duyệt giữ nguyên (bfcache) hoặc nạp lại khi quay lại từ web khác.
    const hienLai = (e: PageTransitionEvent) => { if (e.persisted) soat(); };
    const soat = () => {
      const chon = docNgonNgu(document.cookie);
      if (chon && chon !== ngonNguCuaDuong(window.location.pathname)) doiNgonNgu(chon);
    };
    const dieuHuong = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (dieuHuong?.type === "back_forward") soat();
    window.addEventListener("popstate", lui, true);
    window.addEventListener("pageshow", hienLai);
    return () => {
      window.removeEventListener("popstate", lui, true);
      window.removeEventListener("pageshow", hienLai);
    };
  }, []);

  // Địa chỉ đổi ngôn ngữ bằng đường khác (Quay lại, liên kết sang bản kia): chữ trên trang theo ngay.
  useEffect(() => xemTruoc(ngonNguCuaDuong(duong)), [duong]);

  // Trong lúc đợi máy chủ, liên kết và biểu mẫu trên trang còn trỏ về ngôn ngữ cũ: bấm ngay thì vẫn đi tới bản của ngôn ngữ vừa chọn.
  // Nghe ở `window`, trước React và Next.
  useEffect(() => {
    const dich = () => { const l = ngonNguCuaDuong(window.location.pathname); return dangDoi(l) ? l : null; };
    const lienKet = (e: MouseEvent) => {
      const l = dich(), a = l && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) ? (e.target as Element).closest?.<HTMLAnchorElement>("a[href]") : null;
      if (!l || !a || a.target || a.hasAttribute("download") || a.closest(".lang-switch")) return;
      const u = new URL(a.href);
      if (u.origin !== window.location.origin || /^\/(api|_)|\./.test(u.pathname) || ngonNguCuaDuong(u.pathname) === l) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      router.push(`${doiDuong(u.pathname, l)}${u.search}${u.hash}`);
    };
    const guiMau = (e: SubmitEvent) => {
      const l = dich(), o = l && (e.target as HTMLFormElement).querySelector<HTMLInputElement>('input[type="hidden"][name="locale"]');
      if (l && o) o.value = l;
    };
    window.addEventListener("click", lienKet, true);
    window.addEventListener("submit", guiMau, true);
    return () => { window.removeEventListener("click", lienKet, true); window.removeEventListener("submit", guiMau, true); };
  }, [router]);

  // Máy rảnh thì tải sẵn bộ chữ của ngôn ngữ kia, để chữ mới hiện ngay bằng đúng phông.
  useEffect(() => {
    if (typeof requestIdleCallback !== "function") { const h = setTimeout(taiPhong, 1500); return () => clearTimeout(h); }
    const h = requestIdleCallback(taiPhong, { timeout: 4000 });
    return () => cancelIdleCallback(h);
  }, []);

  return (
    <>
      <NeoCuon ngonNgu={ngonNgu} />
      <CuaChu ngonNgu={ngonNgu} />
    </>
  );
}
