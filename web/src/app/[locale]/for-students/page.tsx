import { getLocale } from "next-intl/server";
import TrangGioiThieu from "@/components/trang/TrangGioiThieu";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(await getLocale(), "/for-students");
}

export default function Page() {
  return <TrangGioiThieu trang="hocSinh" route="/for-students" buoc={1} chinh={{ href: "/vao", nhan: "auth.vaoBangMa" }} phu={{ href: "/demo", nhan: "nav./demo" }} />;
}
