/** Trang cổng khi chưa đăng nhập / chưa cấu hình / không tìm thấy: một khối chữ rõ ràng, không lộ gì. */
export default function TrangCan({ tieuDe, noiDung }: { tieuDe: string; noiDung: string }) {
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{tieuDe}</h1>
        <p className="lede">{noiDung}</p>
      </div>
    </div>
  );
}
