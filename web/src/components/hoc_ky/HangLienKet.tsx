/**
 * GG1: một nơi để đi tới là một hàng liên kết (tên bên trái, tình trạng ngắn bên phải), cùng cột với `HangGap`.
 * Dùng trong `.hang-gap-ds`.
 */
export default function HangLienKet({ href, ten, tinhTrang }: { href: string; ten: string; tinhTrang?: string }) {
  return (
    <a className="hang-lk" href={href}>
      <span>{ten}</span>{tinhTrang ? <span className="hang-gap-tt">{tinhTrang}</span> : null}
    </a>
  );
}
