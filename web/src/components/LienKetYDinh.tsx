"use client";

import NextLink from "next/link";
import { useState, type ComponentProps, type FocusEvent, type PointerEvent, type TouchEvent } from "react";

/**
 * GL9: không liên kết nào tải trước khi trang vừa mở (trang nào cũng vẽ động, mỗi lần tải trước là một lượt qua proxy và một lần vẽ).
 * Chỉ khi người dùng tỏ ý (rê chuột, focus, chạm) thì liên kết đó mới được tải trước, theo đúng `prefetch` người gọi đặt.
 */
export function useYDinh(prefetch: ComponentProps<typeof NextLink>["prefetch"], p: Pick<ComponentProps<"a">, "onPointerEnter" | "onFocus" | "onTouchStart">) {
  const [sapBam, setSapBam] = useState(false);
  return {
    prefetch: sapBam ? prefetch : (false as const),
    onPointerEnter: (e: PointerEvent<HTMLAnchorElement>) => {
      setSapBam(true);
      p.onPointerEnter?.(e);
    },
    onFocus: (e: FocusEvent<HTMLAnchorElement>) => {
      setSapBam(true);
      p.onFocus?.(e);
    },
    onTouchStart: (e: TouchEvent<HTMLAnchorElement>) => {
      setSapBam(true);
      p.onTouchStart?.(e);
    },
  };
}

/** `next/link` cho địa chỉ đã có tiền tố ngôn ngữ (LienKet, PortalTabs). */
export function LienKetThuong(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} {...useYDinh(props.prefetch, props)} />;
}
