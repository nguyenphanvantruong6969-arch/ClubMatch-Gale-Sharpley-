/** NM10: hạn đọc theo hai chặng, lời dặn rồi ngày giờ viết lớn trên dòng riêng (H6). `children` là câu chữ mờ đi kèm. */
export default function HanLon({ nhan, gio, children }: { nhan: React.ReactNode; gio: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="han-lon">
      <p>{nhan}</p>
      <p className="moi-han">{gio}</p>
      {children}
    </div>
  );
}
