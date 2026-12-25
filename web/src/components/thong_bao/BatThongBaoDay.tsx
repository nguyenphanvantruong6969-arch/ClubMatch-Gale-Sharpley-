"use client";

// NF3: bật / tắt thông báo đẩy trên máy này (Web Push). Chỉ hỏi quyền khi người dùng bấm nút.
import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";
import { useEffect, useState } from "react";
import HangGap from "@/components/cong_cu_clb/HangGap";
import { luuPushAction, xoaPushAction } from "@/app/[locale]/notifications/push_actions";
import { cungKhoa, khoaSangByte, trangThaiDau, type TrangThaiDay } from "@/lib/thong_bao/push_khach";

const KHOA = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

/** Service worker do DangKyOffline đăng ký (chỉ bản chạy thật); chờ nó chạy tối đa 10 giây, quá thì không bật được. */
async function laySw(): Promise<ServiceWorkerRegistration> {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, loi) => setTimeout(() => loi(new Error("chua_co_service_worker")), 10000)),
  ]);
}

const daBan = (sub: PushSubscription) => {
  const j = sub.toJSON();
  return { endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" };
};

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
      // Máy đã có đăng ký: gắn lại cho người đang đăng nhập (máy dùng chung), máy bị gỡ phía máy chủ thì hiện là chưa bật.
      .then(async (s): Promise<TrangThaiDay> => (s && (await luuPushAction(daBan(s))).ok ? "da_bat" : "chua_bat"))
      .catch((): TrangThaiDay => "chua_bat");
    void dauTien.then(setTt);
  }, []);

  async function bat() {
    setBan(true); setLoi(false);
    try {
      const quyen = await Notification.requestPermission();
      if (quyen !== "granted") { setTt(quyen === "denied" ? "bi_chan" : "chua_bat"); return; }
      const reg = await laySw();
      const khoa = khoaSangByte(KHOA);
      let sub = await reg.pushManager.getSubscription();
      if (sub && !cungKhoa(sub.options.applicationServerKey, khoa)) { await sub.unsubscribe(); sub = null; }
      sub = sub ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: khoa as BufferSource });
      const r = await luuPushAction(daBan(sub));
      if (r.ok) setTt("da_bat");
      else { await sub.unsubscribe().catch(() => false); setLoi(true); }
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

  // PM3: hàng này đứng trên danh sách nên có mặt ngay từ đầu (kể cả lúc đang kiểm), để danh sách không bị đẩy xuống.
  if (KHOA === "" || tt === "chua_cau_hinh") return null;
  return (
    <div className="hang-gap-ds">
      {/* Chữ tình trạng luôn giữ chỗ (ẩn khi chưa biết hoặc không có), nên hàng không cao thêm sau khi kiểm xong. */}
      <HangGap nhom="tb" ten={t.giu("tieuDe")} tinhTrang={<span data-an={tt === "da_bat" || tt === "chua_bat" ? undefined : ""}>{tt === "da_bat" ? t.giu("dangBat") : t.giu("chuaBat")}</span>}>
        <p className="muted" aria-live="polite">{tt !== "dang_kiem" && t.giu(`trangThai.${tt}`)}</p>
        {tt === "chua_bat" && <NutGui type="button" className="btn btn-secondary d-gon" onClick={bat} dang={ban}>{t.giu("bat")}</NutGui>}
        {tt === "da_bat" && <NutGui type="button" className="link-btn d-gon" onClick={tat} dang={ban}>{t.giu("tat")}</NutGui>}
        {loi && <p role="alert">{t.giu("loi")}</p>}
      </HangGap>
    </div>
  );
}
