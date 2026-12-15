/**
 * UI10 (TextEffect, preset "blur", per word): mỗi từ hiện dần, mờ thành rõ, lần lượt. Thành phần server, không JavaScript.
 * Trình đọc màn hình đọc nguyên câu (`aria-label`), các mảnh từ bị ẩn. Hiệu ứng tắt khi giảm chuyển động (motion.css).
 */
export function tachTu(chu: string): string[] {
  return chu.split(/(\s+)/).filter(Boolean).reduce<string[]>((ds, m) => {
    if (/^\s+$/.test(m) && ds.length) ds[ds.length - 1] += m;
    else ds.push(m);
    return ds;
  }, []);
}

export default function ChuHienTungTu({ chu, as: The = "span", id }: { chu: string; as?: "h1" | "h2" | "p" | "span"; id?: string }) {
  return (
    <The id={id} className="text-effect" aria-label={chu}>
      {tachTu(chu).map((w, i) => (
        <span key={i} className="w" aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>
          {w}
        </span>
      ))}
    </The>
  );
}
