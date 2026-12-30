/** Dấu của một mốc tiến độ: tick xanh = đã xong, chấm cam = đang ở đây, vòng xám = chưa tới. Hình khác nhau, không chỉ màu. */
export default function MocTienDo({ so }: { so?: number }) {
  return (
    <span className="moc" aria-hidden="true">
      <svg viewBox="0 0 16 16" focusable="false"><path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="2.25" /></svg>
      {so != null && <span>{so}</span>}
    </span>
  );
}
