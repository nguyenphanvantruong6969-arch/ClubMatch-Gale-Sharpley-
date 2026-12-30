import MocTienDo from "@/components/ui/MocTienDo";

/** NH6: các bước của phiếu trên một vạch ngắn, đứng cùng dòng với chữ «Bước 1 trên 3» nên không đẩy câu lạc bộ xuống. */
export default function VachBuoc({ b, tong }: { b: number; tong: number }) {
  return (
    <span className="vach-buoc" aria-hidden="true">
      {Array.from({ length: tong }, (_, i) => (
        <span key={i} data-state={i + 1 < b ? "done" : i + 1 === b ? "current" : "todo"}><MocTienDo /></span>
      ))}
    </span>
  );
}
