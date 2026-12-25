"use client";
import { useEffect, useState, type ReactNode } from "react";
import { chuoiCamKet } from "@/lib/phan_bo/tu_kiem";

/** BM4: trình duyệt tự tính SHA-256(hạt giống ‖ term_id ‖ muối) và so với cam kết đã công bố lúc mở cổng. */
export default function KiemCamKet({ hatGiong, termId, muoi, camKet, nhan }: {
  hatGiong: number; termId: string; muoi: string; camKet: string;
  nhan: Record<"dangTinh" | "khop" | "lech" | "khongTinhDuoc", ReactNode>;
}) {
  const [kq, setKq] = useState<"dang" | "khop" | "lech" | "loi">("dang");
  const [bam, setBam] = useState("");
  useEffect(() => {
    let huy = false;
    (async () => {
      try {
        const so = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(chuoiCamKet(hatGiong, termId, muoi)));
        const hex = Array.from(new Uint8Array(so), (b) => b.toString(16).padStart(2, "0")).join("");
        if (!huy) { setBam(hex); setKq(hex === camKet ? "khop" : "lech"); }
      } catch {
        if (!huy) setKq("loi");
      }
    })();
    return () => { huy = true; };
  }, [hatGiong, termId, muoi, camKet]);
  return (
    <div className="notice-item" aria-live="polite">
      <p className="notice-text">
        {kq === "dang" && <span className="muted">{nhan.dangTinh}</span>}
        {kq === "khop" && <span className="chip chip-ok">{nhan.khop}</span>}
        {kq === "lech" && <strong className="chip">{nhan.lech}</strong>}
        {kq === "loi" && <span className="muted">{nhan.khongTinhDuoc}</span>}
      </p>
      {bam && <p className="muted"><code className="ma-dai">{bam}</code></p>}
    </div>
  );
}
