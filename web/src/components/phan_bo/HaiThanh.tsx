/** Hai thanh mảnh như màn kiosk: số chỗ (trên) và số học sinh chọn đầu tiên (dưới). Hình chỉ minh hoạ, chữ cạnh nó nói đủ. */
export default function HaiThanh({ cho, nv1, lon, kieu }: { cho: number; nv1: number; lon: number; kieu: "tang" | "giam" | "giu" }) {
  const rong = (n: number) => ({ inlineSize: `${((100 * n) / Math.max(1, lon)).toFixed(1)}%` });
  return (
    <span className="gy-hai-thanh" aria-hidden="true">
      <span className="gy-thanh-mong la-cho" style={rong(cho)} />
      <span className={`gy-thanh-mong la-${kieu}`} style={rong(nv1)} />
    </span>
  );
}
