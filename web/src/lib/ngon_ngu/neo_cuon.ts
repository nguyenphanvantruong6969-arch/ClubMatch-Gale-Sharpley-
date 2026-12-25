// NN1: chữ Việt và chữ Anh dài ngắn khác nhau, nên phần phía trên thay chữ thì phần đang đọc bị đẩy đi. Trước khi chữ đổi, nhớ phần tử
// đang nằm ở đầu vùng nhìn; đổi xong thì cuộn bù để nó đứng đúng chỗ cũ. Chỉ gọi trong trình duyệt.

export type Neo = { el: Element; dinh: number }[] | null;

/** Phần tử đầu tiên của nội dung chính nằm dưới đầu trang, kèm các phần tử bao nó (phòng khi chính nó không còn). Đang ở đầu trang thì không cần neo. */
export function layNeo(): Neo {
  const chinh = document.getElementById("main");
  if (!chinh || window.scrollY < 1) return null;
  const dauTrang = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
  for (let y = Math.max(0, dauTrang) + 4; y < window.innerHeight; y += 16) {
    let el: Element | null = document.elementsFromPoint(window.innerWidth / 2, y).find((e) => chinh.contains(e) && e !== chinh) ?? null;
    // Phần tử bao cả màn hình (khung trang) không nói được đang đọc tới đâu: tìm tiếp xuống dưới.
    if (!el || el.getBoundingClientRect().top < -window.innerHeight) continue;
    const ra: NonNullable<Neo> = [];
    for (; el && el !== chinh; el = el.parentElement) ra.push({ el, dinh: el.getBoundingClientRect().top });
    return ra;
  }
  return null;
}

/** Cuộn bù phần chênh, tức thì. Trình duyệt tự neo cuộn thì tạm tắt, để không bù hai lần. */
export function traNeo(neo: Neo) {
  const giu = neo?.find((x) => x.el.isConnected);
  if (!giu) return;
  const lech = giu.el.getBoundingClientRect().top - giu.dinh;
  if (Math.abs(lech) >= 1) window.scrollBy({ top: lech, behavior: "instant" });
}
