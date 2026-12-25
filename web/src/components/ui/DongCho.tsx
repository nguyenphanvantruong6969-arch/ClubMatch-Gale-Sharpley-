"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "@/i18n/dich";
import { SU_KIEN_CHO } from "./NutGui";

/** Việc xong trước mốc này thì không hiện đồng hồ, để một lần chạy nhanh không nháy số. */
const TU_GIAY = 3;

/** Đồng hồ thời gian đã chạy. Đo bằng giờ thật của máy, không đếm nhịp, nên thẻ bị ẩn rồi mở lại vẫn đúng. */
function DaChay() {
  const [giay, setGiay] = useState(0);
  useEffect(() => {
    const dau = performance.now();
    const id = setInterval(() => setGiay(Math.floor((performance.now() - dau) / 1000)), 500);
    return () => clearInterval(id);
  }, []);
  return giay < TU_GIAY ? null : <ChuGio giay={giay} />;
}

/** Trình đọc màn hình đã nghe tên việc; không đọc lại từng giây. */
function ChuGio({ giay }: { giay: number }) {
  const t = useTranslations("a11y");
  return <span className="dong-cho-gio" aria-hidden="true"> {giay < 60 ? t.giu("daChay", { s: giay }) : t.giu("daChayPhut", { p: Math.floor(giay / 60), s: giay % 60 })}</span>;
}

/**
 * PX32 (luật L3): việc có thể quá 10 giây thì nói rõ đang làm gì và đã chạy bao lâu. Không có phần trăm hay tên bước, vì máy chủ không báo.
 * Đặt cạnh `NutGui` trong cùng <form>, hoặc truyền `dang` khi trạng thái đang chạy nằm ở nơi khác.
 * `children`: ghi chú hiện khi chưa chạy. Ghi chú và dòng báo nằm chung một ô, nên trang không nhảy khi đổi qua lại.
 */
export default function DongCho({ viec, dang, children }: { viec: string; dang?: boolean; children?: ReactNode }) {
  const { pending } = useFormStatus();
  const dangChay = dang ?? pending;
  useEffect(() => {
    if (!dangChay) return;
    // `BaoDangXuLy` đọc tên việc thay cho câu chung «Đang xử lý».
    document.dispatchEvent(new CustomEvent(SU_KIEN_CHO, { detail: viec }));
    return () => { document.dispatchEvent(new CustomEvent(SU_KIEN_CHO, { detail: false })); };
  }, [dangChay, viec]);
  if (!dangChay && !children) return null;
  return (
    <span className="dong-cho">
      {children && <span className="muted" data-an={dangChay || undefined}>{children}</span>}
      {dangChay && <span className="dong-cho-chu">{viec}<DaChay /></span>}
    </span>
  );
}
