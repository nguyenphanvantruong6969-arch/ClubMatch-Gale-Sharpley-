"use client";

import { Component, use, useEffect, useRef, useTransition } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { diaChiMoi, doiNgonNgu } from "@/lib/ngon_ngu/doi";
import { ngonNguCuaDuong } from "@/lib/ngon_ngu/duong";
import { batDauLay, cuaChu, daHien, hienChu, layChoDung, ngheTai, taiPhong, type ChoDung } from "@/lib/ngon_ngu/muot";
import { layNeo, traNeo, type Neo } from "@/lib/ngon_ngu/neo_cuon";
import { docNgonNgu } from "@/lib/ngon_ngu/nho";

const THU_TOI_DA = 3;

/** `getSnapshotBeforeUpdate` là chỗ duy nhất React cho đọc trang NGAY TRƯỚC khi chữ đổi; hàm hook không có bước này. */
class NeoCuon extends Component<{ ngonNgu: string }> {
  getSnapshotBeforeUpdate(truoc: { ngonNgu: string }): { neo: Neo; cho: ChoDung | null } | null {
    if (truoc.ngonNgu === this.props.ngonNgu) return null;
    document.documentElement.style.setProperty("overflow-anchor", "none");
    return { neo: layNeo(), cho: layChoDung() };
  }
  componentDidUpdate(truoc: { ngonNgu: string }, _tt: unknown, cu: { neo: Neo; cho: ChoDung | null } | null) {
    if (truoc.ngonNgu === this.props.ngonNgu) return;
    traNeo(cu?.neo ?? null);
    hienChu(cu?.cho ?? null);
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.style.removeProperty("overflow-anchor")));
  }
  render() {
    return null;
  }
}

/** NN2: chữ mới đã về thì giữ lại một nhịp cho chữ cũ mờ đi. Lượt lấy chữ là một transition, nên trong lúc đợi React giữ nguyên trang cũ. */
function CuaChu({ ngonNgu }: { ngonNgu: string }) {
  const doi = cuaChu(ngonNgu);
  if (doi) use(doi);
  useEffect(() => daHien(ngonNgu), [ngonNgu]);
  return null;
}

/**
 * NN1: một trang, hai ngôn ngữ. Luật duy nhất: địa chỉ nói ngôn ngữ nào thì chữ trên trang theo ngôn ngữ đó. Lệch nhau (vừa bấm VI / EN,
 * vừa quay lại một trang cũ) thì lấy chữ mới bằng `router.refresh()`: React giữ nguyên mọi phần tử và trạng thái, chỉ thay chữ.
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
    if (lan.current.n++ < THU_TOI_DA) lay(() => { batDauLay(); router.refresh(); });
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

  useEffect(() => ngheTai(), []);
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
