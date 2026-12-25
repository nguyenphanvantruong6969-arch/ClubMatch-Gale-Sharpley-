import type { ReactNode } from "react";
/** Trang cổng khi chưa đăng nhập / chưa cấu hình / không tìm thấy: một khối chữ rõ ràng, không lộ gì. */
export default function TrangCan({ tieuDe, noiDung, tabs }: { tieuDe: ReactNode; noiDung: ReactNode; tabs?: ReactNode }) {
  return (
    <div className="wrap page">
      {tabs}
      <div className="page-head">
        <h1>{tieuDe}</h1>
        <p className="lede">{noiDung}</p>
      </div>
    </div>
  );
}
