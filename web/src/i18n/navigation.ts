import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// `usePathname` nằm ở lib/ngon_ngu/dung_trang.ts (NN1): bản của next-intl đọc ngôn ngữ đang hiện, nên sai trong lúc chữ mới đang tới.
// GL9: `Link` chỉ tải trước khi người dùng tỏ ý.
export { Link } from "@/components/LienKetNgonNgu";
export const { getPathname, redirect } = createNavigation(routing);
