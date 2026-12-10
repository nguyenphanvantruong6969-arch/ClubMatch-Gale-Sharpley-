"use client";

import Script from "next/script";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { requestOtp, signInWithGoogle, verifyOtp } from "@/app/[locale]/sign-in/actions";
import type { ActionResult } from "@/lib/auth/result";

declare global {
  interface Window {
    turnstile?: { reset: (widget?: string | HTMLElement) => void };
  }
}

function ErrorLine({ result, id }: { result: ActionResult<unknown> | null; id: string }) {
  const t = useTranslations("errors");
  if (!result || result.ok) return null;
  return (
    <p className="field-error" id={id} role="alert">
      {result.errors.map((e) => t(e.code, e.params)).join(" ")}
    </p>
  );
}

export default function SignInForm({ next, siteKey, failed }: { next: string; siteKey: string | null; failed: boolean }) {
  const t = useTranslations("auth");
  const [sent, sendCode, sending] = useActionState(requestOtp, null);
  const [checked, checkCode, checking] = useActionState(verifyOtp, null);
  const [google, startGoogle, googling] = useActionState(signInWithGoogle, null);
  const codeRef = useRef<HTMLInputElement>(null);
  const email = sent?.ok ? sent.data.email : null;

  // A Turnstile token works once: get a fresh one after every attempt; move focus to the code field when it appears.
  useEffect(() => {
    if (sent) window.turnstile?.reset();
  }, [sent]);
  useEffect(() => {
    if (email) codeRef.current?.focus();
  }, [email]);

  return (
    <div className="auth">
      {failed ? (
        <p className="field-error" role="alert">
          {/* Redirected back from Google with an error */}
          {t("googleFailed")}
        </p>
      ) : null}

      <form action={startGoogle} className="auth-block">
        <input type="hidden" name="next" value={next} />
        <button type="submit" className="btn btn-primary btn-block" disabled={googling}>
          {t("google")}
        </button>
        <ErrorLine result={google} id="google-error" />
      </form>

      <p className="auth-or" aria-hidden="true">
        <span>{t("or")}</span>
      </p>

      {email ? (
        <form action={checkCode} className="auth-block">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={next} />
          <p className="note" role="status">
            {t("codeSent", { email })}
          </p>
          <div className="field">
            <label htmlFor="code">{t("codeLabel")}</label>
            <input
              ref={codeRef}
              id="code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]*"
              maxLength={7}
              required
              aria-describedby={checked && !checked.ok ? "code-error" : "code-hint"}
            />
            <p className="hint" id="code-hint">
              {t("codeHint")}
            </p>
            <ErrorLine result={checked} id="code-error" />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={checking}>
            {t("verify")}
          </button>
        </form>
      ) : (
        <form action={sendCode} className="auth-block">
          <div className="field">
            <label htmlFor="email">{t("emailLabel")}</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              aria-describedby={sent && !sent.ok ? "email-error" : "email-hint"}
            />
            <p className="hint" id="email-hint">
              {t("emailHint")}
            </p>
            <ErrorLine result={sent} id="email-error" />
          </div>
          {siteKey ? (
            <>
              <div className="cf-turnstile" data-sitekey={siteKey} data-theme="light" />
              <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
            </>
          ) : (
            <p className="note">{t("noCaptcha")}</p>
          )}
          <button type="submit" className="btn btn-secondary btn-block" disabled={sending}>
            {t("sendCode")}
          </button>
        </form>
      )}
    </div>
  );
}
