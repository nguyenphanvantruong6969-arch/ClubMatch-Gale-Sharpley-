"use client";
import type { ReactNode } from "react";
import { useId, useState, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { giuChu } from "@/i18n/giu_cho";
import NutGui from "@/components/ui/NutGui";
import { boMaMoi, DO_DAI_MA_MOI, trangThaiGo } from "@/lib/thanh_vien/ma_moi";

function ngheDiaChi(goi: () => void) {
  window.addEventListener("hashchange", goi);
  return () => window.removeEventListener("hashchange", goi);
}

/**
 * UX16: ô nhập mã mời. Viết hoa và bỏ cách/gạch ngay khi gõ, dán cả đường dẫn `…?ma=…` cũng lấy ra đúng mã,
 * đếm ký tự, báo ký tự lạ ngay; nút gửi chỉ bật khi đủ 10 ký tự. Máy chủ vẫn kiểm lại (`chuanHoaMaMoi`).
 */
export default function OMaMoi(p: {
  nhan: ReactNode;
  goiY: ReactNode;
  nut: ReactNode;
  /** Câu báo khi gõ, theo ngôn ngữ đang xem và ngôn ngữ kia (mẫu có {n}, {tong}). */
  chu: Record<"nay" | "kia", Record<"dem" | "du" | "ky_tu_la" | "thua", string>>;
  macDinh?: string;
  /** SV3: vừa đăng nhập xong để tham gia: nói rõ còn phải bấm nút. */
  nhac?: ReactNode;
}) {
  const id = useId(), l = useLocale();
  // AV1 (ASVS 14.2.1): liên kết mời để mã sau `#`, phần không gửi tới máy chủ; chỉ trình duyệt đọc được. Liên kết `?ma=` cũ vẫn chạy.
  const bam = useSyncExternalStore(ngheDiaChi, () => window.location.hash, () => "");
  const [daGo, datMa] = useState<string | null>(null);
  // Mã điền sẵn giữ nguyên dù trang được dựng lại sau khi cookie nhớ mã đã bỏ.
  const [dienSan] = useState(() => boMaMoi(p.macDinh ?? ""));
  // Giữ câu nhắc cả khi trang dựng lại sau khi bỏ cookie.
  const [nhac] = useState(() => p.nhac);
  const ma = daGo ?? (/^#ma=/i.test(bam) ? boMaMoi(bam).slice(0, 40) : dienSan);
  const tt = trangThaiGo(ma);
  const loi = tt === "ky_tu_la" || tt === "thua";
  const [nay, kia] = [p.chu.nay, p.chu.kia].map((c) => c[tt === "ky_tu_la" || tt === "thua" || tt === "du" ? tt : "dem"].replace("{n}", String(ma.length)).replace("{tong}", String(DO_DAI_MA_MOI)));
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
          {tt === "rong" ? "" : giuChu(nay, kia, l)}
        </span>
      </div>
      {nhac && <p role="status"><strong>{nhac}</strong></p>}
      <NutGui className="btn btn-primary" disabled={tt !== "du"}>{p.nut}</NutGui>
    </>
  );
}
