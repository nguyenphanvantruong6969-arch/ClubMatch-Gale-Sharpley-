import { getLocale } from "next-intl/server";
import TrangGioiThieu from "@/components/trang/TrangGioiThieu";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(await getLocale(), "/for-schools");
}

export default function Page() {
  return <TrangGioiThieu trang="truong" route="/for-schools" buoc={1} chinh={{ href: "/register-school", nhan: "auth.dangKyTruong" }} phu={{ href: "/how-it-works", nhan: "nav./how-it-works" }} />;
}
