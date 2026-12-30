"use client";

import { useTranslations } from "@/i18n/dich";
import { useActionState } from "react";
import { xoaPushAction } from "@/app/[locale]/notifications/push_actions";
import { signOut } from "@/app/[locale]/sign-out/actions";
import { KENH_PHIEN } from "@/components/CanhPhien";
import NutGui from "@/components/ui/NutGui";
import { goMayTruocKhiThoat } from "@/lib/thong_bao/push_khach";

/** Sign-out button (NF3: first removes this device from push notifications, best effort). On success the action redirects; on failure it returns `{ok:false, errors}` and the message is shown. */
export default function SignOutForm() {
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  // NF3: gỡ thông báo đẩy của tài khoản này khỏi máy trước khi đăng xuất (máy dùng chung ở trường).
  const [result, action] = useActionState(async (prev: Awaited<ReturnType<typeof signOut>> | null) => {
    await goMayTruocKhiThoat(xoaPushAction);
    // AV1 (ASVS 14.3.1): báo các thẻ khác che nội dung.
    if (typeof BroadcastChannel === "function") {
      const k = new BroadcastChannel(KENH_PHIEN);
      k.postMessage("dang_xuat");
      k.close();
    }
    return signOut(prev);
  }, null);
  return (
    <form action={action} className="auth-block">
      <NutGui className="btn btn-primary btn-block">
        {t.giu("signOut")}
      </NutGui>
      {result && !result.ok ? (
        <p className="field-error" role="alert">{te.ghep((te) => result.errors.map((e) => te(e.code, e.params)).join(" "))}</p>
      ) : null}
    </form>
  );
}
