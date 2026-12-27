"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { capMaDangKyAction, doiMucAction } from "@/app/[locale]/a/[org]/passkey/actions";
import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";
import { ngayGio } from "@/i18n/ngay_gio";
import type { Kq } from "@/lib/db/rest";

export type NguoiHien = { id: string; ten: string; email: string; quanTri: boolean; toi: boolean; soKhoa: number; maDen: string | null };
type Muc = "tat" | "quan_tri" | "can_bo";
const MUC: readonly Muc[] = ["tat", "quan_tri", "can_bo"];

export default function PasskeyTruong({ orgId, muc, nguoi }: { orgId: string; muc: Muc; nguoi: NguoiHien[] }) {
  const t = useTranslations("passkey");
  const router = useRouter();
  const luc = ngayGio(useLocale(), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const [chon, setChon] = useState<Muc>(muc);
  const [dang, setDang] = useState<string | null>(null);
  const [loi, setLoi] = useState<{ o: string; code: string } | null>(null);
  const [xong, setXong] = useState<Muc | null>(null);
  const [hoi, setHoi] = useState<string | null>(null);
  const [ma, setMa] = useState<{ id: string; ma: string } | null>(null);
  const thieu = (qt: boolean) => nguoi.filter((n) => n.quanTri === qt && n.soKhoa === 0).length;
  const soThieu = chon === "tat" ? 0 : thieu(true) + (chon === "can_bo" ? thieu(false) : 0);

  async function chay<T>(o: string, lam: () => Promise<Kq<T>>, sau: (d: T | null) => void) {
    setDang(o);
    setLoi(null);
    setXong(null);
    try {
      const r = await lam();
      if (r.ok) {
        sau(r.data);
        router.refresh();
      } else {
        setLoi({ o, code: r.errors[0]?.code ?? "loi_chung" });
      }
    } catch {
      setLoi({ o, code: "khong_ket_noi" });
    }
    setDang(null);
  }

  const cauLoi = (o: string) => loi?.o === o && (
    <p className="field-error" role="alert">
      {t.giu(loi.code === "can_dang_nhap_lai" ? "truong.canDangNhapLai" : t.has(`loi.${loi.code}`) ? `loi.${loi.code}` : "loi.loi_chung")}
      {loi.code === "can_dang_nhap_lai" && <> <Link href="/sign-out">{t.giu("toiDangXuat")}</Link></>}
      {(loi.code === "pk_can_xac_nhan" || loi.code === "pk_can_du_phong") && <> <Link href="/passkeys">{t.giu("truong.toiPasskey")}</Link></>}
    </p>
  );
  const cap = (n: NguoiHien) => chay(n.id, () => capMaDangKyAction(orgId, n.id, n.soKhoa > 0), (d) => { setHoi(null); if (d) setMa({ id: n.id, ma: d }); });

  return (
    <>
      <section className="section" aria-labelledby="muc">
        <h2 id="muc">{t.giu("truong.mucTieuDe")}</h2>
        <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void chay("muc", () => doiMucAction(orgId, chon), () => setXong(chon)); }}>
          <fieldset className="chon-muc">
            <legend className="visually-hidden">{t.giu("truong.mucTieuDe")}</legend>
            {MUC.map((m) => (
              <label key={m} className="check">
                <input type="radio" name="muc" value={m} checked={chon === m} onChange={() => { setChon(m); setXong(null); }} />
                {t.giu(`truong.muc.${m}`)}
              </label>
            ))}
          </fieldset>
          {soThieu > 0 && chon !== muc && <p>{t.giu("truong.thieu", { n: soThieu })}</p>}
          {cauLoi("muc")}
          {xong && <p className="note" role="status">{t.giu(`truong.daLuu.${xong}`)}</p>}
          <p><NutGui className="btn btn-primary" dang={dang === "muc"}>{t.giu("truong.luu")}</NutGui></p>
        </form>
      </section>

      <section className="section" aria-labelledby="cb">
        <h2 id="cb">{t.giu("truong.canBo")}</h2>
        <ul className="list-rows ds-can-bo">
          {nguoi.map((n) => (
            <li key={n.id} className="list-row">
              <span>
                <strong>{n.ten}</strong><br />
                <span className="muted">{t.ghep((t) => [n.ten === n.email ? "" : n.email, t(n.quanTri ? "truong.quanTri" : "truong.giaoVien"), t("truong.soKhoa", { n: n.soKhoa })].filter(Boolean).join(", "))}</span>
                {n.maDen && ma?.id !== n.id && <><br /><span className="muted">{t.ghep((t, l) => t("truong.maDen", { luc: luc(n.maDen, l) }))}</span></>}
              </span>
              {!n.toi && hoi !== n.id && ma?.id !== n.id && (
                <span className="row-actions">
                  {n.soKhoa > 0
                    ? <button type="button" className="link-btn" onClick={() => { setHoi(n.id); setLoi(null); }}>{t.giu("truong.datLai")}</button>
                    : <NutGui type="button" className="link-btn" dang={dang === n.id} onClick={() => void cap(n)}>{t.giu(n.maDen ? "truong.capMaMoi" : "truong.capMa")}</NutGui>}
                </span>
              )}
              {hoi === n.id && (
                <div className="hang-day">
                  <p>{t.giu("truong.datLaiHoi", { ten: n.ten })}</p>
                  <p className="row-actions">
                    <NutGui type="button" className="btn btn-secondary" dang={dang === n.id} onClick={() => void cap(n)}>{t.giu("truong.datLaiChac")}</NutGui>
                    <button type="button" className="link-btn" onClick={() => setHoi(null)}>{t.giu("thoi")}</button>
                  </p>
                </div>
              )}
              {ma?.id === n.id && (
                <div className="hang-day" role="status">
                  <p>{t.giu("truong.maMoi", { ten: n.ten })}</p>
                  <p className="invite-code">{ma.ma}</p>
                  <p><button type="button" className="link-btn" onClick={() => setMa(null)}>{t.giu("truong.maDaDua")}</button></p>
                </div>
              )}
              {loi?.o === n.id && <div className="hang-day">{cauLoi(n.id)}</div>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
