/** Thông báo: thành công (`ok`), lỗi (`err`, chữ gỉ đỏ + dấu chữ), hoặc danh sách điều cần làm. Chỉ nhận CHỮ đã dịch. */
export default function ThongBao({ loai, tieuDe, muc }: { loai: "ok" | "err" | "info"; tieuDe: string; muc?: string[] }) {
  return (
    <div className={`notice notice-${loai}`} role={loai === "err" ? "alert" : "status"}>
      <p>{loai === "ok" ? "✓ " : ""}{tieuDe}</p>
      {muc && muc.length > 0 && (
        <ul>
          {muc.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
