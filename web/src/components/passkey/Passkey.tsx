"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { useLocale } from "next-intl";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  batDauDangKyAction, batDauXacNhanAction, doiTenAction, dungMaAction, goKhoaAction,
  hoanTatDangKyAction, hoanTatXacNhanAction, taoMaAction,
} from "@/app/[locale]/passkeys/actions";
import NutGui from "@/components/ui/NutGui";
import Field from "@/components/ui/Field";
import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";
import { ngayGio } from "@/i18n/ngay_gio";
import type { Kq } from "@/lib/db/rest";
import { maLoi, TRANG_CU, trongHop } from "./loi";

export type KhoaHien = { id: string; ten: string; loai: "thiet_bi" | "dong_bo"; tu: string; dung: string | null };

export default function Passkey({ khoa, daXacNhan, soMa }: { khoa: KhoaHien[]; daXacNhan: boolean; soMa: number }) {
  const t = useTranslations("passkey");
  const router = useRouter();
  const ngay = ngayGio(useLocale(), { dateStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const [dang, setDang] = useState<string | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [ten, setTen] = useState("");
  const [ma, setMa] = useState("");
  const [sua, setSua] = useState<{ id: string; kieu: "ten" | "go"; ten: string } | null>(null);
  const [daDoi, setDaDoi] = useState(false);
  const [maMoi, setMaMoi] = useState<string[] | null>(null);
  const coKhoa = khoa.length > 0;
  const duocSua = !coKhoa || daXacNhan;

  async function chay(viec: string, lam: () => Promise<Kq<unknown>>, xong?: () => void) {
    setDang(viec);
    setLoi(null);
    try {
      const r = await lam();
      const code = r.ok ? null : r.errors[0]?.code ?? "loi_chung";
      setLoi(code);
      if (!code) xong?.();
      if (!code || TRANG_CU.includes(code)) router.refresh();
    } catch (e) {
      setLoi(maLoi(e));
    }
    setDang(null);
  }

  const them = () => chay("them", async () => {
    const o = await batDauDangKyAction();
    if (!o.ok || !o.data) return o;
    return hoanTatDangKyAction(await trongHop(startRegistration({ optionsJSON: o.data })), ten);
  }, () => { setTen(""); setDaDoi(true); });

  const xacNhan = () => chay("xacNhan", async () => {
    const o = await batDauXacNhanAction();
    if (!o.ok || !o.data) return o;
    return hoanTatXacNhanAction(await trongHop(startAuthentication({ optionsJSON: o.data })));
  });

  return (
    <div>
      {loi && <p className="field-error" role="alert">{t.giu(t.has(`loi.${loi}`) ? `loi.${loi}` : "loi.loi_chung")}{loi === "can_dang_nhap_lai" && <> <Link href="/sign-out">{t.giu("toiDangXuat")}</Link></>}</p>}
      {/* AV2 (ASVS 7.4.3): vừa thêm hay gỡ passkey thì mời xem và đóng các phiên khác. */}
      {daDoi && !loi && <p className="note" role="status">{t.giu("daDoi")} <Link href="/sessions">{t.giu("xemPhien")}</Link></p>}

      {coKhoa && !daXacNhan && (
        <section className="auth-block">
          <p>{t.giu("canXacNhan")}</p>
          <NutGui type="button" className="btn btn-primary" dang={dang === "xacNhan"} onClick={xacNhan}>{t.giu("xacNhan")}</NutGui>
          <details className="gy-mo">
            <summary>{t.giu("matKhoa")}</summary>
            <form className="auth-block" onSubmit={(e) => { e.preventDefault(); void chay("ma", () => dungMaAction(ma), () => setMa("")); }}>
              <Field label={t.giu("maKhoiPhuc")} value={ma} onChange={(e) => setMa(e.target.value)} required autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              <NutGui className="btn btn-secondary" dang={dang === "ma"}>{t.giu("dungMa")}</NutGui>
            </form>
          </details>
        </section>
      )}

      {coKhoa && (
        <ul className="notice-list">
          {khoa.map((k) => (
            <li key={k.id} className="notice-item">
              <p className="notice-text">{k.ten}</p>
              <p className="note">
                {t.ghep((t, l) => `${t(k.loai === "dong_bo" ? "dongBo" : "trenThietBi")}. ${t("tu", { ngay: ngay(k.tu, l) })}${k.dung ? ` ${t("dungLan", { ngay: ngay(k.dung, l) })}` : ""}`)}
              </p>
              {daXacNhan && sua?.id !== k.id && (
                <p className="row-actions">
                  <button type="button" className="link-btn" onClick={() => setSua({ id: k.id, kieu: "ten", ten: k.ten })}>{t.giu("doiTen")}</button>
                  <button type="button" className="link-btn" onClick={() => setSua({ id: k.id, kieu: "go", ten: k.ten })}>{t.giu("go")}</button>
                </p>
              )}
              {sua?.id === k.id && sua.kieu === "ten" && (
                <form onSubmit={(e) => { e.preventDefault(); void chay("ten", () => doiTenAction(k.id, sua.ten), () => setSua(null)); }}>
                  <Field label={t.giu("tenKhoa")} value={sua.ten} maxLength={60} required onChange={(e) => setSua({ ...sua, ten: e.target.value })} />
                  <p className="row-actions">
                    <NutGui className="btn btn-secondary" dang={dang === "ten"}>{t.giu("luu")}</NutGui>
                    <button type="button" className="link-btn" onClick={() => setSua(null)}>{t.giu("thoi")}</button>
                  </p>
                </form>
              )}
              {sua?.id === k.id && sua.kieu === "go" && (
                <div>
                  <p>{t.giu(khoa.length === 1 ? "goCuoi" : "goHoi")}</p>
                  <p className="row-actions">
                    <NutGui type="button" className="btn btn-secondary" dang={dang === "go"} onClick={() => void chay("go", () => goKhoaAction(k.id), () => { setSua(null); setMaMoi(null); setDaDoi(true); })}>{t.giu("goChac")}</NutGui>
                    <button type="button" className="link-btn" onClick={() => setSua(null)}>{t.giu("thoi")}</button>
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {duocSua && (
        <form key={khoa.length} className="auth-block" onSubmit={(e) => { e.preventDefault(); void them(); }}>
          <Field label={t.giu("tenKhoa")} hint={t.giu("tenGoiY")} value={ten} maxLength={60} required onChange={(e) => setTen(e.target.value)} />
          <NutGui className={coKhoa ? "btn btn-secondary" : "btn btn-primary"} dang={dang === "them"}>{t.giu("them")}</NutGui>
        </form>
      )}

      {coKhoa && daXacNhan && (
        <section className="section">
          <h2>{t.giu("maKhoiPhuc")}</h2>
          {maMoi ? (
            <>
              <p>{t.giu("maLuu")}</p>
              <ul className="notice-list num">{maMoi.map((m) => <li key={m} className="notice-item"><code>{m}</code></li>)}</ul>
              <button type="button" className="link-btn" onClick={() => setMaMoi(null)}>{t.giu("maDaLuu")}</button>
            </>
          ) : (
            <>
              <p className="note">{soMa ? t.giu("maCon", { n: soMa }) : t.giu("maChua")}</p>
              <NutGui type="button" className="btn btn-secondary" dang={dang === "tao"} onClick={() => chay("tao", async () => {
                const r = await taoMaAction();
                if (r.ok) setMaMoi(r.data);
                return r;
              })}>{t.giu(soMa ? "maTaoLai" : "maTao")}</NutGui>
            </>
          )}
        </section>
      )}
    </div>
  );
}
