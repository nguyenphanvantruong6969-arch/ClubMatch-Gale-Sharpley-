"use client";

import { startRegistration } from "@simplewebauthn/browser";
import { useState } from "react";
import { nhapMaDangKyAction, themKhoaDauBatDauAction, themKhoaDauHoanTatAction } from "@/app/[locale]/confirm/actions";
import Field from "@/components/ui/Field";
import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import type { Kq } from "@/lib/db/rest";
import { maLoi, trongHop } from "./loi";

/** Trường đã bật mà tài khoản chưa có passkey: nhập mã đăng ký, rồi thêm passkey đầu tiên. `ve` đã qua safeNextPath ở máy chủ. */
export default function KhoaDau({ ve, daNhapMa }: { ve: string; daNhapMa: boolean }) {
  const t = useTranslations("passkey");
  const [buocHai, setBuocHai] = useState(daNhapMa);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [ma, setMa] = useState("");
  const [ten, setTen] = useState("");

  async function chay(lam: () => Promise<Kq<unknown>>, xong: () => void) {
    setDang(true);
    setLoi(null);
    try {
      const r = await lam();
      if (r.ok) return xong();
      const code = r.errors[0]?.code ?? "loi_chung";
      setLoi(code);
      // Mã đã hết hạn giữa chừng: quay lại ô nhập mã.
      if (code === "pk_can_ma_dang_ky") setBuocHai(false);
    } catch (e) {
      setLoi(maLoi(e));
    } finally {
      setDang(false);
    }
  }
  const nhap = () => chay(() => nhapMaDangKyAction(ma), () => setBuocHai(true));
  const them = () => chay(async () => {
    const o = await themKhoaDauBatDauAction();
    if (!o.ok || !o.data) return o;
    return themKhoaDauHoanTatAction(await trongHop(startRegistration({ optionsJSON: o.data })), ten);
  }, () => window.location.assign(ve));

  return (
    <form key={String(buocHai)} className="auth-block" onSubmit={(e) => { e.preventDefault(); void (buocHai ? them() : nhap()); }}>
      <p>{t.giu(buocHai ? "trang.themDau" : "trang.chuaCoKhoa")}</p>
      {loi && <p className="field-error" role="alert">{t.giu(t.has(`loi.${loi}`) ? `loi.${loi}` : "loi.loi_chung")}</p>}
      {buocHai
        ? <Field label={t.giu("tenKhoa")} hint={t.giu("tenGoiY")} value={ten} maxLength={60} required onChange={(e) => setTen(e.target.value)} />
        : <Field label={t.giu("trang.maDangKy")} value={ma} required autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => setMa(e.target.value)} />}
      <NutGui className="btn btn-primary" dang={dang}>{t.giu(buocHai ? "them" : "trang.tiepTuc")}</NutGui>
    </form>
  );
}
