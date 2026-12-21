"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Nhãn nút đóng (đã dịch). */
  closeLabel: string;
  children: ReactNode;
};

/**
 * Hộp thoại gốc `<dialog>` + `showModal()`: trình duyệt lo bẫy focus, Esc, lớp nền và trả focus về nút đã mở.
 * Chỉ nhấp vào lớp nền (không phải nội dung) mới đóng. `open` là nguồn sự thật; `onClose` chạy đúng một lần mỗi khi hộp đóng (Esc, nút đóng, lớp nền hoặc `open=false`).
 */
export default function Dialog({ open, onClose, title, closeLabel, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTieuDe = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dlg"
      aria-labelledby={idTieuDe}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
    >
      <div className="dlg-body">
        <div className="dlg-head">
          <h2 id={idTieuDe}>{title}</h2>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => ref.current?.close()}>{closeLabel}</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
