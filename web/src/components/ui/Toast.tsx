"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type ToastKieu = "ok" | "info" | "loi";
type Muc = { id: number; kieu: ToastKieu; chu: string };
type Ngu = { hien: (chu: string, kieu?: ToastKieu) => void };

const Ctx = createContext<Ngu | null>(null);
export const THOI_GIAN_TOAST_MS = 6000;

/**
 * Thông báo ngắn góc màn hình. Hai vùng live luôn có mặt trong trang (`role="status"` cho ok/info, `role="alert"` cho lỗi),
 * chỉ thêm / bớt phần tử bên trong nên trình đọc màn hình đọc được. Thông báo ok/info tự tắt sau 6 giây và dừng đếm khi
 * rê chuột hoặc có focus; thông báo lỗi ở lại đến khi người dùng đóng.
 */
export function ToastProvider({ children, closeLabel }: { children: ReactNode; closeLabel: string }) {
  const [ds, setDs] = useState<Muc[]>([]);
  const dem = useRef(0);
  const dong = useCallback((id: number) => setDs((x) => x.filter((m) => m.id !== id)), []);
  const hien = useCallback((chu: string, kieu: ToastKieu = "ok") => {
    const id = ++dem.current;
    setDs((x) => [...x.slice(-2), { id, kieu, chu }]);
  }, []);
  const ngu = useMemo(() => ({ hien }), [hien]);
  const item = (m: Muc) => <ToastItem key={m.id} muc={m} closeLabel={closeLabel} onDong={dong} />;
  return (
    <Ctx.Provider value={ngu}>
      {children}
      <div className="toast-region">
        <div role="status">{ds.filter((m) => m.kieu !== "loi").map(item)}</div>
        <div role="alert">{ds.filter((m) => m.kieu === "loi").map(item)}</div>
      </div>
    </Ctx.Provider>
  );
}

function ToastItem({ muc, closeLabel, onDong }: { muc: Muc; closeLabel: string; onDong: (id: number) => void }) {
  const [dung, setDung] = useState(false);
  useEffect(() => {
    if (muc.kieu === "loi" || dung) return;
    const h = setTimeout(() => onDong(muc.id), THOI_GIAN_TOAST_MS);
    return () => clearTimeout(h);
  }, [muc.id, muc.kieu, dung, onDong]);
  return (
    <div
      className={`toast toast-${muc.kieu}`}
      onMouseEnter={() => setDung(true)}
      onMouseLeave={() => setDung(false)}
      onFocus={() => setDung(true)}
      onBlur={() => setDung(false)}
    >
      <span>{muc.chu}</span>
      <button type="button" className="toast-x" onClick={() => onDong(muc.id)} aria-label={closeLabel}>×</button>
    </div>
  );
}

export function useToast(): Ngu {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast cần <ToastProvider>");
  return c;
}
