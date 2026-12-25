"use client";
import type { ReactNode } from "react";
import { useId, useState } from "react";
import NutGui from "@/components/ui/NutGui";
import { boMaMoi, DO_DAI_MA_MOI, trangThaiGo } from "@/lib/thanh_vien/ma_moi";

/**
 * UX16: ô nhập mã mời. Viết hoa và bỏ cách/gạch ngay khi gõ, dán cả đường dẫn `…?ma=…` cũng lấy ra đúng mã,
 * đếm ký tự, báo ký tự lạ ngay; nút gửi chỉ bật khi đủ 10 ký tự. Máy chủ vẫn kiểm lại (`chuanHoaMaMoi`).
 */
export default function OMaMoi(p: {
  nhan: ReactNode;
  goiY: ReactNode;
  nut: ReactNode;
  chu: { dem: string; du: string; kyTuLa: string; thua: string };
  macDinh?: string;
}) {
  const id = useId();
  const [ma, datMa] = useState(() => boMaMoi(p.macDinh ?? ""));
  const tt = trangThaiGo(ma);
  const loi = tt === "ky_tu_la" || tt === "thua";
  const bao = tt === "ky_tu_la" ? p.chu.kyTuLa : tt === "thua" ? p.chu.thua : tt === "du" ? p.chu.du
    : p.chu.dem.replace("{n}", String(ma.length)).replace("{tong}", String(DO_DAI_MA_MOI));
  return (
    <>
      <div className="field">
        <label htmlFor={`${id}-ma`}>{p.nhan}</label>
        <input
          id={`${id}-ma`} name="ma" type="text" required autoComplete="off" autoCapitalize="characters" spellCheck={false}
          inputMode="text" enterKeyHint="go" className="invite-code" value={ma} aria-invalid={loi || undefined}
          aria-describedby={`${id}-goi-y ${id}-bao`}
          onChange={(e) => datMa(boMaMoi(e.target.value).slice(0, 40))}
        />
        <span className="hint" id={`${id}-goi-y`}>{p.goiY}</span>
        <span className={loi ? "hint hint-loi" : "hint"} id={`${id}-bao`} aria-live="polite" data-trang-thai={tt}>
          {tt === "rong" ? "" : bao}
        </span>
      </div>
      <NutGui className="btn btn-primary" disabled={tt !== "du"}>{p.nut}</NutGui>
    </>
  );
}
