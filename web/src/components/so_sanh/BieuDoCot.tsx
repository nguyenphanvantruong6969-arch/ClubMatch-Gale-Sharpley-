/**
 * BS4: một biểu đồ cột nhỏ (small multiple) cho MỘT chỉ số qua các học kỳ. Máy chủ vẽ SVG, không thư viện.
 * Cùng trục 0..max trong một biểu đồ; nhãn giá trị ngay trên cột (không cần rê chuột); bảng số liệu nằm cạnh trang.
 * Cột mô phỏng gạch chéo, không chỉ đổi màu.
 */
export type CotVe = { nhan: string; v: number | null; moPhong: boolean };

const R = 320;
const C = 96;
const LE = 8;
const DAY = 22;

export default function BieuDoCot({ ten, cot, max, dinhDang, moTa, idMau }: {
  ten: string; cot: CotVe[]; max: number; dinhDang: (v: number) => string; moTa: string; idMau: string;
}) {
  const gioiHan = max > 0 ? max : 1;
  const rong = (R - 2 * LE) / Math.max(1, cot.length);
  const cao = C - 26 - DAY;
  return (
    <figure className="bs4-ve">
      <figcaption>{ten}</figcaption>
      <svg viewBox={`0 0 ${R} ${C}`} role="img" aria-label={moTa} width="100%" style={{ maxInlineSize: "26rem" }}>
        <defs>
          <pattern id={idMau} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" style={{ fill: "var(--surface-raised)" }} />
            <rect width="3" height="6" style={{ fill: "var(--action)" }} />
          </pattern>
        </defs>
        <line x1={LE} x2={R - LE} y1={C - DAY} y2={C - DAY} style={{ stroke: "var(--border)" }} strokeWidth="1" />
        {cot.map((c, i) => {
          const x = LE + i * rong + rong * 0.2;
          const w = rong * 0.6;
          const h = c.v === null ? 0 : Math.max(1, (Math.min(c.v, gioiHan) / gioiHan) * cao);
          const y = C - DAY - h;
          return (
            <g key={i}>
              {c.v !== null && (
                <rect x={x} y={y} width={w} height={h} rx="2"
                  style={{ fill: c.moPhong ? `url(#${idMau})` : "var(--action)", stroke: "var(--action)" }} strokeWidth={c.moPhong ? 1 : 0} />
              )}
              <text x={x + w / 2} y={c.v === null ? C - DAY - 4 : y - 4} textAnchor="middle" fontSize="11" style={{ fill: "var(--text)" }}>
                {c.v === null ? "–" : dinhDang(c.v)}
              </text>
              <text x={x + w / 2} y={C - 7} textAnchor="middle" fontSize="10" style={{ fill: "var(--text-2)" }}>
                {c.nhan.length > 12 ? `${c.nhan.slice(0, 11)}…` : c.nhan}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
