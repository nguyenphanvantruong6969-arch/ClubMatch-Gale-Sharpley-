"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type ToastKieu = "ok" | "info" | "loi";
type Muc = { id: number; kieu: ToastKieu; chu: string };
type Ngu = { hien: (chu: string, kieu?: ToastKieu) => void };

const Ctx = createContext<Ngu | null>(null);
export const THOI_GIAN_TOAST_MS = 6000;

/** Thông báo ngắn góc màn hình. Lỗi dùng `role="alert"`, còn lại `role="status"`. Tự tắt sau 6 giây; có nút đóng. */
export function ToastProvider({ children, closeLabel }: { children: ReactNode; closeLabel: string }) {
  const [ds, setDs] = useState<Muc[]>([]);
  const dem = useRef(0);
  const dong = useCallback((id: number) => setDs((x) => x.filter((m) => m.id !== id)), []);
  const hien = useCallback((chu: string, kieu: ToastKieu = "ok") => {
    const id = ++dem.current;
    setDs((x) => [...x.slice(-2), { id, kieu, chu }]);
  }, []);
  const ngu = useMemo(() => ({ hien }), [hien]);
  return (
    <Ctx.Provider value={ngu}>
      {children}
      <div className="toast-region">
        {ds.map((m) => <ToastItem key={m.id} muc={m} closeLabel={closeLabel} onDong={dong} />)}
      </div>
    </Ctx.Provider>
  );
}

function ToastItem({ muc, closeLabel, onDong }: { muc: Muc; closeLabel: string; onDong: (id: number) => void }) {
  useEffect(() => {
    const h = setTimeout(() => onDong(muc.id), THOI_GIAN_TOAST_MS);
    return () => clearTimeout(h);
  }, [muc.id, onDong]);
  return (
    <div className={`toast toast-${muc.kieu}`} role={muc.kieu === "loi" ? "alert" : "status"}>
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
