"use client";

import { useRef } from "react";
import { useTranslations } from "@/i18n/dich";
import { docNgay, themDau, vietNgay } from "@/lib/giao_dien/o_ngay";

/**
 * NM6 (Truong, 2026-12-30: ngày viết DD/MM/YYYY): ô ngày dùng chung cho mọi biểu mẫu.
 * Người dùng thấy và gõ vào ô chữ; ô ngày của trình duyệt nằm trong suốt trên hình tờ lịch, mở lịch chọn ngày và mang giá trị gửi đi,
 * nên máy chủ nhận đúng như trước. Máy không chạy JavaScript thì ô của trình duyệt hiện ra như thường (globals.css, `scripting: none`).
 */
export default function ONgay({ id, name, defaultValue = "", min, max, required, disabled, form, gio = false, tuGui = false }: {
  id?: string; name: string; defaultValue?: string; min?: string; max?: string; required?: boolean; disabled?: boolean; form?: string;
  /** Có cả giờ phút. */
  gio?: boolean;
  /** Chọn trên lịch là gửi luôn biểu mẫu (LG11). Đang gõ thì chờ Enter hoặc nút. */
  tuGui?: boolean;
}) {
  const t = useTranslations("oNgay");
  const goc = useRef<HTMLInputElement>(null);
  const chu = useRef<HTMLInputElement>(null);
  const go = useRef(false);
  const mau = gio ? "DD/MM/YYYY HH:MM" : "DD/MM/YYYY";
  const cauLoi = () => {
    const g = goc.current!, v = g.validity;
    if (chu.current!.value.trim() && !g.value) return t(gio ? "saiGio" : "sai");
    if (v.valueMissing) return t("thieu");
    if (v.rangeUnderflow) return t("som", { ngay: vietNgay(min!) });
    if (v.rangeOverflow) return t("muon", { ngay: vietNgay(max!) });
    return "";
  };
  return (
    <span className={gio ? "o-ngay o-ngay-gio" : "o-ngay"} key={defaultValue}>
      <input ref={goc} className="o-ngay-goc" type={gio ? "datetime-local" : "date"} name={name} form={form} defaultValue={defaultValue} min={min} max={max}
        required={required} disabled={disabled} tabIndex={-1} aria-hidden="true"
        onKeyDown={() => { go.current = true; }} onPointerDown={() => { go.current = false; }}
        onChange={(e) => {
          const o = e.currentTarget;
          chu.current!.value = vietNgay(o.value);
          chu.current!.setCustomValidity("");
          if (tuGui && !go.current && o.value && o.validity.valid) o.form?.requestSubmit();
        }}
        onInvalid={(e) => {
          // Báo lỗi ở ô chữ, không ở ô trong suốt; nhiều ô cùng sai thì chỉ báo ô đầu tiên.
          e.preventDefault();
          const o = e.currentTarget;
          const dau = [...(o.form?.elements ?? [])].find((x) => x instanceof HTMLElement && "validity" in x && !(x as HTMLInputElement).validity.valid && !x.matches("fieldset"));
          chu.current!.setCustomValidity(cauLoi());
          if (dau === o) chu.current!.reportValidity();
        }} />
      <input ref={chu} id={id} className="o-ngay-chu" type="text" inputMode="numeric" autoComplete="off" placeholder={mau} form={form}
        defaultValue={vietNgay(defaultValue)} disabled={disabled} aria-required={required || undefined}
        onChange={(e) => {
          const o = e.currentTarget;
          if ((e.nativeEvent as InputEvent).inputType === "insertText") o.value = themDau(o.value, gio);
          goc.current!.value = docNgay(o.value, gio) ?? "";
          o.setCustomValidity(o.value.trim() && !goc.current!.value ? cauLoi() : "");
        }}
        onBlur={(e) => {
          const o = e.currentTarget;
          if (goc.current!.value) o.value = vietNgay(goc.current!.value);
          o.setCustomValidity(o.value.trim() ? cauLoi() : "");
        }} />
      <svg className="o-ngay-hinh" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" focusable="false">
        <rect x="4" y="5.5" width="16" height="14.5" rx="1.5" /><path d="M4 10h16M8.5 3v4M15.5 3v4" />
      </svg>
    </span>
  );
}
