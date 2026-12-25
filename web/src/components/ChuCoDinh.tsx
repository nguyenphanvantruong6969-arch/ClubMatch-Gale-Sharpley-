"use client";

import { useLocale, useMessages } from "next-intl";

/**
 * UI13: nhãn giữ cùng bề rộng ở MỌI ngôn ngữ, nên đổi VI / EN không làm các mục khác xê dịch.
 * Chữ của các ngôn ngữ còn lại nằm chồng cùng ô lưới, ẩn (`visibility: hidden`, `aria-hidden`): ô rộng bằng nhãn dài nhất.
 * NN3: `data-l` nói bản đó là ngôn ngữ nào, để bấm VI / EN thì bản có sẵn hiện ngay (giu_cho.css).
 * Nhãn lấy từ `navMoiNgonNgu` (layout gửi nhóm `nav` của mọi ngôn ngữ, rất nhỏ).
 */
export default function ChuCoDinh({ khoa }: { khoa: string }) {
  const m = useMessages() as { nav?: Record<string, string>; navMoiNgonNgu?: Record<string, Record<string, string>> };
  const l = useLocale();
  const hien = m.nav?.[khoa] ?? khoa;
  const bong = Object.entries(m.navMoiNgonNgu ?? {}).map(([k, n]) => [k, n[khoa]]).filter(([, c]) => c && c !== hien);
  return (
    <span className="chu-co-dinh">
      <span data-l={bong.length ? l : undefined}>{hien}</span>
      {bong.map(([k, c], i) => (
        <span key={i} className="chu-bong" data-l={k} aria-hidden="true">
          {c}
        </span>
      ))}
    </span>
  );
}
