"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { signOut } from "@/app/[locale]/sign-out/actions";

/** Sign-out button. On success the action redirects; on failure it returns `{ok:false, errors}` and the message is shown. */
export default function SignOutForm() {
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const [result, action, pending] = useActionState(signOut, null);
  return (
    <form action={action} className="auth-block">
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {t("signOut")}
      </button>
      {result && !result.ok ? (
        <p className="field-error" role="alert">
          {result.errors.map((e) => te(e.code, e.params)).join(" ")}
        </p>
      ) : null}
    </form>
  );
}
