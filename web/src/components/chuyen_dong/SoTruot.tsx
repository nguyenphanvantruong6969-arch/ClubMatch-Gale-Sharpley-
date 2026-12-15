/**
 * UI10 (SlidingNumber): mỗi chữ số lăn từ 0 tới giá trị thật. Thành phần server, không JavaScript.
 * Chữ thật nằm trong `.visually-hidden` cho trình đọc màn hình; cột số bị ẩn. Ký tự không phải số giữ nguyên.
 */
export default function SoTruot({ so, className }: { so: string; className?: string }) {
  return (
    <span className={className}>
      <span className="visually-hidden">{so}</span>
      <span className="slide-num" aria-hidden="true">
        {[...so].map((c, k) =>
          /\d/.test(c) ? (
            <span key={k} className="slide-col" style={{ "--d": Number(c), "--k": k } as React.CSSProperties}>
              {"0123456789".split("").map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          ) : (
            <span key={k}>{c}</span>
          ),
        )}
      </span>
    </span>
  );
}
