"use client";

import { useTranslations } from "@/i18n/dich";
import { useActionState, useEffect, useRef, useState } from "react";
import { requestOtp, signInWithGoogle, verifyOtp } from "@/app/[locale]/sign-in/actions";
import type { ActionResult } from "@/lib/auth/result";
import TurnstileWidget from "@/components/TurnstileWidget";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";

function ErrorLine({ result, id }: { result: ActionResult<unknown> | null; id: string }) {
  const t = useTranslations("errors");
  if (!result || result.ok) return null;
  return (
    <p className="field-error" id={id} role="alert">{t.ghep((t) => result.errors.map((e) => t(e.code, e.params)).join(" "))}</p>
  );
}

/** Biểu tượng G của Google, đúng bốn màu theo quy định thương hiệu của họ. */
function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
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
  const emailRef = useRef<HTMLInputElement>(null);
  // PM3: giữ email đã gõ khi máy chủ báo lỗi (biểu mẫu tự xoá ô sau mỗi lần gửi) và khi quay lại để sửa.
  const [emailGo, datEmailGo] = useState("");
  const [boQua, datBoQua] = useState<typeof sent>(null);
  const email = sent?.ok && sent !== boQua ? sent.data.email : null;
  // Lỗi của mã cũ không theo sang bước nhập mã mới.
  const [maCu, datMaCu] = useState<typeof checked>(null);
  const loiMa = checked === maCu ? null : loi(checked);

  // Move focus to the code field when it appears. (TurnstileWidget gets a fresh token after every attempt.)
  useEffect(() => {
    if (email) codeRef.current?.focus();
  }, [email]);
  // Chữ gõ hoặc trình duyệt tự điền trước khi trang chạy được: nhận lấy, để lần dựng lại sau không ghi đè bằng ô rỗng.
  useEffect(() => {
    const san = emailRef.current?.value;
    if (san) datEmailGo(san);
  }, []);
  useEffect(() => {
    if (boQua) emailRef.current?.focus();
  }, [boQua]);

  return (
    <div className="auth">
      {failed ? (
        <p className="field-error" role="alert">{t.ghep((t) => t("googleFailed"))}</p>
      ) : null}

      {/* PM3: đang chờ mã thì màn hình chỉ còn một việc là nhập mã. */}
      {!email && (
        <>
          <form action={startGoogle} className="auth-block nut-google">
            <input type="hidden" name="next" value={next} />
            <Button type="submit" kieu="secondary" block pending={googling} nhanDangXuLy={tp("pending")}>
              <GoogleG />
              {t.giu("google")}
            </Button>
            <ErrorLine result={google} id="google-error" />
          </form>

          <p className="auth-or" aria-hidden="true">
            <span>{t.giu("or")}</span>
          </p>
        </>
      )}

      {email ? (
        <form action={checkCode} className="auth-block">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={next} />
          <p className="note" role="status">
            {t.giu("codeSent", { email })}
          </p>
          <Field
            ref={codeRef}
            label={t.giu("codeLabel")}
            hint={t.giu("codeHint")}
            error={loiMa}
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
            {t.giu("verify")}
          </Button>
          <button type="button" className="link-btn" onClick={() => { datBoQua(sent); datMaCu(checked); }}>{t.giu("doiEmail")}</button>
        </form>
      ) : (
        <form action={sendCode} className="auth-block">
          <Field
            label={t.giu("emailLabel")}
            hint={t.giu("emailHint")}
            error={loi(sent)}
            ref={emailRef}
            value={emailGo}
            onChange={(e) => datEmailGo(e.target.value)}
            id="email"
            placeholder={t("emailViDu")}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
          />
          {siteKey ? (
            <TurnstileWidget siteKey={siteKey} resetKey={sent} />
          ) : (
            <p className="note">{t.giu("noCaptcha")}</p>
          )}
          <Button type="submit" block pending={sending} nhanDangXuLy={tp("pending")}>
            {t.giu("sendCode")}
          </Button>
        </form>
      )}
    </div>
  );
}
