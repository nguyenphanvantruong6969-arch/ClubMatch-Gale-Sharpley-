"use client";

import { createNavigation } from "next-intl/navigation";
import type { ComponentProps } from "react";
import { routing } from "@/i18n/routing";
import { useYDinh } from "./LienKetYDinh";

const { Link: LinkNgonNgu } = createNavigation(routing);

/** `Link` của next-intl, chỉ tải trước khi người dùng tỏ ý (GL9). Xuất lại qua `@/i18n/navigation`. */
export function Link(props: ComponentProps<typeof LinkNgonNgu>) {
  return <LinkNgonNgu {...props} {...useYDinh(props.prefetch, props)} />;
}
