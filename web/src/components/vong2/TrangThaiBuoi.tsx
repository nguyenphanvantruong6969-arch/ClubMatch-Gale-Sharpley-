"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { khacDaLuu } from "@/lib/phan_bo/vong2_da_luu";

/**
 * SV3: dòng «đã lưu» của một buổi ở vòng 2. Đã lưu rồi mà đổi ô chọn thì không còn nói «đã lưu»: máy chủ chưa nhận thay đổi đó.
 * `daLuu`: danh sách máy chủ đang giữ (chỉ những câu lạc bộ còn chọn được).
 */
export default function TrangThaiBuoi({ daLuu, roi, doi }: { daLuu: string[]; roi: ReactNode; doi: ReactNode }) {
  const goc = useRef<HTMLDivElement>(null);
  const [khac, datKhac] = useState(false);
  const khoa = daLuu.join(",");
  useEffect(() => {
    const form = goc.current?.closest("form");
    if (!form) return;
    const xem = () => datKhac(khacDaLuu(new FormData(form).getAll("clb"), khoa ? khoa.split(",") : []));
    xem();
    form.addEventListener("change", xem);
    return () => form.removeEventListener("change", xem);
  }, [khoa]);
  return <div ref={goc} role="status">{khac ? <p><strong>{doi}</strong></p> : <p className="muted">✓ {roi}</p>}</div>;
}
