/**
 * MN1: hộp thoại lớn lên từ chính nút đã mở nó (luật L17), không phải từ giữa màn hình.
 * Đo bằng offset*, không bằng getBoundingClientRect: lúc này hộp đang ở cỡ bắt đầu (0.95) nên khung nhìn thấy đã bị co.
 * CSS đọc `--goc` ở motion.css; không có biến thì hộp lớn lên từ giữa.
 */
export function datGocMo(hop: HTMLElement, nut: HTMLElement) {
  const n = nut.getBoundingClientRect();
  const x = Math.round(n.left + n.width / 2 - hop.offsetLeft);
  const y = Math.round(n.top + n.height / 2 - hop.offsetTop);
  hop.style.setProperty("--goc", `${x}px ${y}px`);
}
