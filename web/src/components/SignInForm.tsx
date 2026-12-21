"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { requestOtp, signInWithGoogle, verifyOtp } from "@/app/[locale]/sign-in/actions";
import type { ActionResult } from "@/lib/auth/result";
import TurnstileWidget from "@/components/TurnstileWidget";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";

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
  const te = useTranslations("errors");
  const tp = useTranslations("px1");
  const loi = (r: ActionResult<unknown> | null) => (r && !r.ok ? r.errors.map((e) => te(e.code, e.params)).join(" ") : null);
  const [sent, sendCode, sending] = useActionState(requestOtp, null);
  const [checked, checkCode, checking] = useActionState(verifyOtp, null);
  const [google, startGoogle, googling] = useActionState(signInWithGoogle, null);
  const codeRef = useRef<HTMLInputElement>(null);
  const email = sent?.ok ? sent.data.email : null;

  // Move focus to the code field when it appears. (TurnstileWidget gets a fresh token after every attempt.)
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
        <Button type="submit" block pending={googling} nhanDangXuLy={tp("pending")}>
          {t("google")}
        </Button>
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
          <Field
            ref={codeRef}
            label={t("codeLabel")}
            hint={t("codeHint")}
            error={loi(checked)}
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={7}
            required
          />
          <Button type="submit" block pending={checking} nhanDangXuLy={tp("pending")}>
            {t("verify")}
          </Button>
        </form>
      ) : (
        <form action={sendCode} className="auth-block">
          <Field
            label={t("emailLabel")}
            hint={t("emailHint")}
            error={loi(sent)}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
          />
          {siteKey ? (
            <TurnstileWidget siteKey={siteKey} resetKey={sent} />
          ) : (
            <p className="note">{t("noCaptcha")}</p>
          )}
          <Button type="submit" kieu="secondary" block pending={sending} nhanDangXuLy={tp("pending")}>
            {t("sendCode")}
          </Button>
        </form>
      )}
    </div>
  );
}
