"use client";

import { useMessages } from "next-intl";

/**
 * UI13: nhãn giữ cùng bề rộng ở MỌI ngôn ngữ, nên đổi VI / EN không làm các mục khác xê dịch.
 * Chữ của các ngôn ngữ còn lại nằm chồng cùng ô lưới, ẩn (`visibility: hidden`, `aria-hidden`): ô rộng bằng nhãn dài nhất.
 * Nhãn lấy từ `navMoiNgonNgu` (layout gửi nhóm `nav` của mọi ngôn ngữ, rất nhỏ).
 */
export default function ChuCoDinh({ khoa }: { khoa: string }) {
  const m = useMessages() as { nav?: Record<string, string>; navMoiNgonNgu?: Record<string, Record<string, string>> };
  const hien = m.nav?.[khoa] ?? khoa;
  const bong = Object.values(m.navMoiNgonNgu ?? {})
    .map((n) => n[khoa])
    .filter((c): c is string => Boolean(c) && c !== hien);
  return (
    <span className="chu-co-dinh">
      <span>{hien}</span>
      {bong.map((c, i) => (
        <span key={i} className="chu-bong" aria-hidden="true">
          {c}
        </span>
      ))}
    </span>
  );
}
