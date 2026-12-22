"use client";

import dynamic from "next/dynamic";
import "./MoPhong.css";

/** PX12: mỗi demo ở một gói riêng. Bốn demo nhỏ có sẵn trong HTML; hình cả trường (tám trăm chấm) chỉ dựng trên trình duyệt, chỗ của nó giữ sẵn. */
export const HocSinhLazy = dynamic(() => import("./HocSinhDemo"));
export const SoSanhLazy = dynamic(() => import("./SoSanhDemo"));
export const ThayCoLazy = dynamic(() => import("./ThayCoDemo"));
export const ClbLazy = dynamic(() => import("./ClbDemo"));
export const CaTruongLazy = dynamic(() => import("./CaTruongDemo"), { ssr: false, loading: () => <div className="mp mp-truong mp-cho" /> });
