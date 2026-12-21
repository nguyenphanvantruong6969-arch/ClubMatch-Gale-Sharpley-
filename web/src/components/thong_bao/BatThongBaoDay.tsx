"use client";

// NF3: bật / tắt thông báo đẩy trên máy này (Web Push). Chỉ hỏi quyền khi người dùng bấm nút.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { luuPushAction, xoaPushAction } from "@/app/[locale]/notifications/push_actions";
import { khoaSangByte, trangThaiDau, type TrangThaiDay } from "@/lib/thong_bao/push_khach";

const KHOA = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

/** Service worker do DangKyOffline đăng ký (chỉ bản chạy thật); chưa có thì không bật được trên máy này. */
async function laySw(): Promise<ServiceWorkerRegistration> {
  const co = await navigator.serviceWorker.getRegistration("/");
  if (!co) throw new Error("chua_co_service_worker");
  return co;
}

export default function BatThongBaoDay() {
  const t = useTranslations("thongBaoDay");
  const [tt, setTt] = useState<TrangThaiDay>("dang_kiem");
  const [ban, setBan] = useState(false);
  const [loi, setLoi] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const dau = trangThaiDau({
      coKhoa: KHOA !== "", coSw: "serviceWorker" in navigator, coPush: "PushManager" in window,
      quyen: "Notification" in window ? Notification.permission : null, ios, standalone,
    });
    const dauTien = dau !== "chua_bat" ? Promise.resolve(dau) : navigator.serviceWorker.getRegistration("/")
      .then((r) => r?.pushManager.getSubscription())
      .then((s): TrangThaiDay => (s ? "da_bat" : "chua_bat"))
      .catch((): TrangThaiDay => "chua_bat");
    void dauTien.then(setTt);
  }, []);

  async function bat() {
    setBan(true); setLoi(false);
    try {
      const quyen = await Notification.requestPermission();
      if (quyen !== "granted") { setTt(quyen === "denied" ? "bi_chan" : "chua_bat"); return; }
      const reg = await laySw();
      const sub = (await reg.pushManager.getSubscription())
        ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: khoaSangByte(KHOA) as BufferSource });
      const j = sub.toJSON();
      const r = await luuPushAction({ endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" });
      if (r.ok) setTt("da_bat"); else setLoi(true);
    } catch {
      setLoi(true);
    } finally {
      setBan(false);
    }
  }

  async function tat() {
    setBan(true); setLoi(false);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { await xoaPushAction(sub.endpoint); await sub.unsubscribe(); }
      setTt("chua_bat");
    } catch {
      setLoi(true);
    } finally {
      setBan(false);
    }
  }

  if (tt === "dang_kiem" || tt === "chua_cau_hinh") return null;
  return (
    <section className="section" aria-labelledby="day-tieu-de">
      <h2 id="day-tieu-de">{t("tieuDe")}</h2>
      <p className="muted" aria-live="polite">{t(`trangThai.${tt}`)}</p>
      {tt === "chua_bat" && <button type="button" className="btn btn-primary btn-small" onClick={bat} disabled={ban}>{t("bat")}</button>}
      {tt === "da_bat" && <button type="button" className="btn btn-secondary btn-small" onClick={tat} disabled={ban}>{t("tat")}</button>}
      {loi && <p role="alert">{t("loi")}</p>}
    </section>
  );
}
