/** Logo mark from the kiosk (`logo.svg`): terracotta circle, radiating proposal lines, ticket in the middle. Decorative. */
export default function Logo({ size = 32 }: { size?: number }) {
  const dots: Array<[number, number, number]> = [
    [95, 120, 9], [20, 200, 12], [88, 270, 9], [115, 368, 12], [285, 368, 9],
    [312, 270, 12], [380, 200, 9], [305, 120, 12], [150, 30, 9], [245, 55, 12],
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <circle cx="200" cy="200" r="200" style={{ fill: "var(--brand)" }} />
      <g style={{ stroke: "var(--surface-raised)" }} strokeWidth="6" strokeLinecap="round">
        {dots.map(([x, y], i) => (
          <line key={i} x1="200" y1="200" x2={x} y2={y} />
        ))}
      </g>
      <g style={{ fill: "var(--surface-raised)" }}>
        {dots.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
        <rect x="158" y="158" width="84" height="84" rx="8" />
      </g>
      <g style={{ stroke: "var(--brand)" }} strokeWidth="3" strokeLinecap="round">
        <line x1="182" y1="192" x2="218" y2="192" />
        <line x1="182" y1="202" x2="218" y2="202" />
        <line x1="182" y1="212" x2="204" y2="212" />
      </g>
    </svg>
  );
}
