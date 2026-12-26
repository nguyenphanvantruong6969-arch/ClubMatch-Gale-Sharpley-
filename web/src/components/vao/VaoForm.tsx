"use client";

import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import { useActionState, useEffect, useId, useState } from "react";
import { vaoBangMa } from "@/app/[locale]/vao/actions";
import TurnstileWidget from "@/components/TurnstileWidget";
import { chuanHoa, DO_DAI, kiemMa } from "@/lib/ma_ca_nhan/ma_chung";

/** Chỉ giữ chữ / số, viết hoa, O->0, I/L->1 (như máy chủ); hiện lại theo nhóm 4 ký tự. */
export function nhomBon(s: string): string {
  return (chuanHoa(s).match(/.{1,4}/g) ?? []).join("-");
}

/**
 * MD4: một ô mã lớn (cách làm của ô mã mời UX16): gõ thường, có gạch, có cách đều được; đọc `#ma=` từ QR; báo "gõ sai"
 * ngay trên trình duyệt nhờ ký tự kiểm tra, trước khi gửi. Máy chủ kiểm lại tất cả.
 */
export default function VaoForm({ locale, siteKey }: { locale: string; siteKey: string | null }) {
  const t = useTranslations("vao");
  const te = useTranslations("errors");
  const id = useId();
  const [kq, gui] = useActionState(vaoBangMa, null);
  const [ma, datMa] = useState("");

  useEffect(() => {
    // QR mở /vao#ma=XXXX-…: lấy mã rồi xoá khỏi thanh địa chỉ (không để lại trong lịch sử trình duyệt).
    const m = window.location.hash.match(/ma=([^&]+)/i);
    if (m) {
      // Một lần lúc gắn: `#…` không tới máy chủ nên không thể là giá trị ban đầu khi dựng trên máy chủ.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      datMa(nhomBon(decodeURIComponent(m[1])));
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
  }, []);

  const tho = chuanHoa(ma);
  const k = kiemMa(tho);
  const loiGo = !k.ok && (k.ly_do === "ky_tu_la" || k.ly_do === "thua" || k.ly_do === "go_sai");
  const bao = k.ok ? t.giu("du") : k.ly_do === "rong" ? "" : k.ly_do === "thieu" ? t.giu("dem", { n: tho.length, tong: DO_DAI })
    : k.ly_do === "go_sai" ? t.giu("goSai") : k.ly_do === "thua" ? t.giu("thua") : t.giu("kyTuLa");
  const canXacMinh = kq && !kq.ok && kq.errors.some((e) => e.code === "vao.can_xac_minh" || e.code === "vao.qua_nhieu_lan_thu");

  return (
    <form action={gui} className="auth-block vao-form">
      <input type="hidden" name="locale" value={locale} />
      <div className="field">
        <label htmlFor={`${id}-ma`}>{t.giu("nhan")}</label>
        <input
          id={`${id}-ma`} name="ma" type="text" required autoComplete="off" autoCapitalize="characters" spellCheck={false}
          inputMode="text" enterKeyHint="go" className="invite-code vao-ma" value={ma} placeholder="XXXX-XXXX-XXXX-XXXX"
          aria-invalid={loiGo || undefined} aria-describedby={`${id}-goi-y ${id}-bao${kq && !kq.ok ? ` ${id}-loi` : ""}`}
          onChange={(e) => datMa(nhomBon(e.target.value).slice(0, 40))}
        />
        <span className="hint" id={`${id}-goi-y`}>{t.giu("goiY")}</span>
        <span className={loiGo ? "hint hint-loi" : "hint"} id={`${id}-bao`} aria-live="polite">{bao}</span>
        {kq && !kq.ok ? (
          <p className="field-error" id={`${id}-loi`} role="alert">{te.ghep((te) => kq.errors.map((e) => te(e.code as never, e.params as never)).join(" "))}</p>
        ) : null}
      </div>
      {canXacMinh && siteKey ? <TurnstileWidget siteKey={siteKey} resetKey={kq} /> : null}
      <NutGui className="btn btn-primary btn-block" disabled={!k.ok}>{t.giu("nut")}</NutGui>
    </form>
  );
}
