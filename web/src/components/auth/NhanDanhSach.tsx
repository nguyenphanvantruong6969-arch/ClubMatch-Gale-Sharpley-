"use client";
// AV1: tự gửi một lần khi trang hiện; máy không chạy JS thì người dùng bấm nút.
import { useEffect, useRef } from "react";
import { nhanDanhSachAction } from "@/app/[locale]/sign-in/nhan_actions";
import NutGui from "@/components/ui/NutGui";
import { useTranslations } from "@/i18n/dich";

export default function NhanDanhSach({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const bieu = useRef<HTMLFormElement>(null);
  const daGui = useRef(false);
  useEffect(() => {
    if (daGui.current) return;
    daGui.current = true;
    bieu.current?.requestSubmit();
  }, []);
  return (
    <form ref={bieu} action={nhanDanhSachAction} className="row-actions">
      <input type="hidden" name="locale" value={locale} />
      <NutGui className="btn btn-secondary">{t.giu("nhanDanhSach.nut")}</NutGui>
    </form>
  );
}
