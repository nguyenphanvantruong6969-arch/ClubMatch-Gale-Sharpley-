"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { useTranslations } from "@/i18n/dich";

/**
 * LG14: thanh bên của cổng quản trị gấp lại còn cột hình, mở ra còn cả chữ. Trạng thái nằm ở mô-đun nên còn nguyên khi đi giữa các trang
 * và khi đổi ngôn ngữ. Không ghi cookie: trang quyền riêng tư kể tên từng cookie, thêm cookie thì phải sửa văn bản đã duyệt.
 */
let gap = false;
const nghe = new Set<() => void>();
const dangKy = (f: () => void) => { nghe.add(f); return () => void nghe.delete(f); };
const dat = (v: boolean) => { gap = v; nghe.forEach((f) => f()); };

export default function KhungBen({ ben, children }: { ben: ReactNode; children: ReactNode }) {
  const t = useTranslations("nav");
  const dangGap = useSyncExternalStore(dangKy, () => gap, () => false);
  return (
    <div className={dangGap ? "khung-cong ben-gap" : "khung-cong"}>
      <div className="khung-ben no-print">
        <button type="button" className="ben-nut" aria-expanded={!dangGap} aria-controls="khung-ben-muc" aria-label={t("qtNhan")} onClick={() => dat(!dangGap)}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="M4.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15V5a1.5 1.5 0 0 1 1.5-1.5zM8 3.5v13" />
            <path d={dangGap ? "m11.5 8 2 2-2 2" : "m13.5 8-2 2 2 2"} />
          </svg>
        </button>
        <div id="khung-ben-muc" className="ben-muc">{ben}</div>
      </div>
      <div className="khung-noi">{children}</div>
    </div>
  );
}
