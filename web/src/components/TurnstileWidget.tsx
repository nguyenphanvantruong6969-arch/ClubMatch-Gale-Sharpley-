"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef } from "react";
import { TURNSTILE_SCRIPT, datLaiTurnstile, goTurnstile, veTurnstile, type TurnstileApi } from "@/lib/auth/turnstile_widget";

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** Hộp "Verify you are human". Tự vẽ mỗi lần gắn vào trang, kể cả khi tới bằng điều hướng phía khách (C2-FIX1). */
export default function TurnstileWidget({ siteKey, resetKey }: { siteKey: string; resetKey?: unknown }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const idRef = useRef<string | null>(null);

  const ve = useCallback(() => {
    // BT11: hộp theo ngôn ngữ và nền sáng / đêm của trang, không theo trình duyệt.
    const { lang, dataset } = document.documentElement;
    idRef.current = veTurnstile(window.turnstile, boxRef.current, siteKey, idRef.current, { theme: dataset.theme === "dark" ? "dark" : "light", language: lang || undefined });
  }, [siteKey]);

  // Đổi VI / EN hay sáng / đêm tại chỗ thì vẽ lại hộp.
  useEffect(() => {
    const nghe = new MutationObserver(() => {
      goTurnstile(window.turnstile, idRef.current);
      idRef.current = null;
      ve();
    });
    nghe.observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "data-theme"] });
    return () => nghe.disconnect();
  }, [ve]);

  useEffect(() => {
    ve(); // api.js đã tải từ trang trước: vẽ ngay; chưa tải thì onReady của Script sẽ vẽ
    return () => {
      goTurnstile(window.turnstile, idRef.current);
      idRef.current = null;
    };
  }, [ve]);

  useEffect(() => {
    if (resetKey) datLaiTurnstile(window.turnstile, idRef.current);
  }, [resetKey]);

  return (
    <>
      <div ref={boxRef} className="turnstile-box" data-testid="turnstile" />
      <Script src={TURNSTILE_SCRIPT} strategy="afterInteractive" onReady={ve} />
    </>
  );
}
