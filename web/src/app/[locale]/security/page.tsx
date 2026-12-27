import { getLocale } from "next-intl/server";
import TrangGioiThieu from "@/components/trang/TrangGioiThieu";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(await getLocale(), "/security");
}

export default function Page() {
  return <TrangGioiThieu trang="anToan" route="/security" phu={{ href: "/privacy", nhan: "footer.links./privacy" }} />;
}
