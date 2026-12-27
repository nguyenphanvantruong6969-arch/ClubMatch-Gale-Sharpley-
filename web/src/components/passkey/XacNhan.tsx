"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import { useState } from "react";
import { xacNhanPhienBangMaAction, xacNhanPhienBatDauAction, xacNhanPhienHoanTatAction } from "@/app/[locale]/confirm/actions";
import Field from "@/components/ui/Field";
import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import type { Kq } from "@/lib/db/rest";
import { maLoi, trongHop } from "./loi";

/** `ve` đã qua safeNextPath ở máy chủ: chỉ là đường trong site. */
export default function XacNhan({ ve }: { ve: string }) {
  const t = useTranslations("passkey");
  const [dang, setDang] = useState<string | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [ma, setMa] = useState("");

  async function chay(viec: string, lam: () => Promise<Kq<unknown>>) {
    setDang(viec);
    setLoi(null);
    try {
      const r = await lam();
      // Tải lại cả trang: các trang trước đó có thể đã vẽ lúc còn bị giữ.
      if (r.ok) return window.location.assign(ve);
      setLoi(r.errors[0]?.code ?? "loi_chung");
    } catch (e) {
      setLoi(maLoi(e));
    }
    setDang(null);
  }

  const xacNhan = () => chay("xacNhan", async () => {
    const o = await xacNhanPhienBatDauAction();
    if (!o.ok || !o.data) return o;
    return xacNhanPhienHoanTatAction(await trongHop(startAuthentication({ optionsJSON: o.data })));
  });

  return (
    <div className="auth-block">
      {loi && <p className="field-error" role="alert">{t.giu(t.has(`loi.${loi}`) ? `loi.${loi}` : "loi.loi_chung")}</p>}
      <NutGui type="button" className="btn btn-primary" dang={dang === "xacNhan"} onClick={xacNhan}>{t.giu("xacNhan")}</NutGui>
      <details className="gy-mo">
        <summary>{t.giu("matKhoa")}</summary>
        <form className="auth-block" onSubmit={(e) => { e.preventDefault(); void chay("ma", () => xacNhanPhienBangMaAction(ma)); }}>
          <Field label={t.giu("maKhoiPhuc")} value={ma} onChange={(e) => setMa(e.target.value)} required autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <NutGui className="btn btn-secondary" dang={dang === "ma"}>{t.giu("dungMa")}</NutGui>
        </form>
      </details>
    </div>
  );
}
