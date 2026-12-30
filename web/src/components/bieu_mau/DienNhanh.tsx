"use client";

import { useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import NutGui from "@/components/ui/NutGui";

/**
 * LG11: những chỗ biểu mẫu tự làm phần người dùng vẫn phải làm tay. Máy chưa chạy JavaScript thì mọi ô và nút vẫn dùng được như thường.
 */
type Chon = SelectHTMLAttributes<HTMLSelectElement> & {
  /** Mã của ô chịu ảnh hưởng, nằm trong cùng biểu mẫu. */
  o: string;
};
const oCua = (el: HTMLSelectElement, id: string) => el.form?.elements.namedItem(id) as HTMLInputElement | null;

/** Chọn thứ thì tên buổi được điền theo; tên người dùng tự gõ thì giữ nguyên. */
export function ChonThu({ o, ...con }: Chon) {
  const daDien = useRef("");
  return (
    <select {...con} onChange={(e) => {
      const ten = oCua(e.currentTarget, o);
      if (!ten || (ten.value && ten.value !== daDien.current)) return;
      ten.value = daDien.current = e.currentTarget.value ? e.currentTarget.selectedOptions[0].text : "";
    }} />
  );
}

/** Loại có giới hạn thì số chỗ là bắt buộc: trình duyệt báo ngay tại ô, không gửi đi rồi mất phần đã gõ. */
export function ChonLoai({ o, ...con }: Chon) {
  return <select {...con} onChange={(e) => { const cho = oCua(e.currentTarget, o); if (cho) cho.required = e.currentTarget.value !== "FREE"; }} />;
}

/** Chọn ngày trên lịch là mở ngày đó. Đang gõ bằng bàn phím thì chờ Enter hoặc nút, vì mỗi phím đã đổi giá trị của ô. */
export function ONgay(p: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const go = useRef(false);
  return (
    <input {...p} type="date" onKeyDown={() => { go.current = true; }} onPointerDown={() => { go.current = false; }}
      onChange={(e) => { if (!go.current && e.currentTarget.value && e.currentTarget.checkValidity()) e.currentTarget.form?.requestSubmit(); }} />
  );
}

const oChon = (form: string) => [...document.querySelectorAll<HTMLInputElement>(`input[type="checkbox"][name="id"][form="${form}"]`)];

/** Đánh dấu hoặc bỏ dấu cả danh sách. `nhan`: mã của tiêu đề đứng cạnh, là tên của ô. */
export function ChonHet({ form, nhan }: { form: string; nhan: string }) {
  return <input type="checkbox" aria-labelledby={nhan} onChange={(e) => { for (const o of oChon(form)) o.checked = e.currentTarget.checked; }} />;
}

/** Nút gửi các hàng đã đánh dấu. Chưa đánh dấu hàng nào thì đưa con trỏ tới hàng đầu tiên. */
export function NutDaChon({ form, children }: { form: string; children: ReactNode }) {
  return (
    <NutGui form={form} className="btn btn-primary" onClick={(e) => {
      const ds = oChon(form);
      if (ds.some((o) => o.checked)) return;
      e.preventDefault();
      ds[0]?.focus();
    }}>{children}</NutGui>
  );
}
