import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// `usePathname` nằm ở lib/ngon_ngu/dung_trang.ts (NN1): bản của next-intl đọc ngôn ngữ đang hiện, nên sai trong lúc chữ mới đang tới.
export const { Link, getPathname, redirect } = createNavigation(routing);
