/** Khung chờ. Ẩn với trình đọc màn hình; trang cha tự có `role="status"` và chữ "Đang tải" (xem `trang/DangTai`). */
export default function Skeleton({ kieu = "dong", dong = 1 }: { kieu?: "dong" | "tieude" | "ngan" | "the"; dong?: number }) {
  const lop = { dong: "skel-line", tieude: "skel-line is-title", ngan: "skel-line is-short", the: "skel-line skel-card" }[kieu];
  return (
    <div className="skel" aria-hidden="true">
      {Array.from({ length: Math.max(1, dong) }, (_, i) => <div key={i} className={lop} />)}
    </div>
  );
}
