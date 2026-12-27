"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { capMaDangKyAction, doiMucAction } from "@/app/[locale]/a/[org]/passkey/actions";
import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import { Link } from "@/i18n/navigation";
import { ngayGio } from "@/i18n/ngay_gio";
import type { Kq } from "@/lib/db/rest";

export type NguoiHien = { id: string; ten: string; email: string; quanTri: boolean; toi: boolean; soKhoa: number; maDen: string | null };
type Muc = "tat" | "quan_tri" | "can_bo";
const MUC: readonly Muc[] = ["tat", "quan_tri", "can_bo"];

export default function PasskeyTruong({ orgId, muc, nguoi, duPhong = true, truong }: {
  orgId: string; muc: Muc; nguoi: NguoiHien[];
  /** Tài khoản đang dùng đã đủ đường dự phòng để bật (hai passkey, hoặc một passkey và mã khôi phục). CSDL vẫn là nơi quyết định. */
  duPhong?: boolean;
  /** Tên trường trong địa chỉ: để trang Passkey có lối quay lại đây. */
  truong?: string;
}) {
  const t = useTranslations("passkey");
  const router = useRouter();
  const luc = ngayGio(useLocale(), { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const [chon, setChon] = useState<Muc>(muc);
  const [dang, setDang] = useState<string | null>(null);
  const [loi, setLoi] = useState<{ o: string; code: string } | null>(null);
  const [xong, setXong] = useState<Muc | null>(null);
  const [hoi, setHoi] = useState<string | null>(null);
  const [ma, setMa] = useState<{ id: string; ma: string } | null>(null);
  // Mức CSDL đang giữ: theo máy chủ, và cập nhật ngay khi một lần lưu thành công (không chờ trang đọc lại).
  const [luu, setLuu] = useState<{ may: Muc; muc: Muc }>({ may: muc, muc });
  if (luu.may !== muc) setLuu({ may: muc, muc });
  const chuaLuu = chon !== luu.muc;

  // Chưa lưu mà rời trang (đóng, tải lại, bấm liên kết) thì hỏi lại: không ai đi mà tưởng đã lưu.
  useEffect(() => {
    if (!chuaLuu) return;
    const dongTrang = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    const bamLienKet = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || a.getAttribute("target") === "_blank" || a.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm(t("truong.roiTrang"))) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", dongTrang);
    document.addEventListener("click", bamLienKet, true);
    return () => { window.removeEventListener("beforeunload", dongTrang); document.removeEventListener("click", bamLienKet, true); };
  }, [chuaLuu, t]);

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
        <p><strong>{t.giu(`truong.hienTai.${luu.muc}`)}</strong></p>
        <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void chay("muc", () => doiMucAction(orgId, chon), () => { setXong(chon); setLuu({ may: muc, muc: chon }); }); }}>
          <fieldset className="chon-muc">
            <legend className="visually-hidden">{t.giu("truong.mucTieuDe")}</legend>
            {MUC.map((m) => (
              <label key={m} className="check">
                <input type="radio" name="muc" value={m} checked={chon === m} onChange={() => { setChon(m); setXong(null); }} />
                {t.giu(`truong.muc.${m}`)}
              </label>
            ))}
          </fieldset>
          {soThieu > 0 && chuaLuu && <p>{t.giu("truong.thieu", { n: soThieu })}</p>}
          {chuaLuu && chon !== "tat" && !duPhong && <p>{t.giu("truong.conThieu")} <Link href={truong ? { pathname: "/passkeys", query: { truong } } : "/passkeys"}>{t.giu("truong.toiPasskey")}</Link></p>}
          {cauLoi("muc")}
          {xong && <p className="note" role="status">{t.giu(`truong.daLuu.${xong}`)}</p>}
          {chuaLuu && <p className="note" role="status">{t.ghep((t) => t("truong.chuaLuu", { muc: t(`truong.muc.${chon}`) }))}</p>}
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
