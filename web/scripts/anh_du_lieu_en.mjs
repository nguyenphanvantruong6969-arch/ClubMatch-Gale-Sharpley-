// TD3: tên và lời trong dữ liệu MÔ PHỎNG của các màn hình chụp, đổi sang tiếng Anh cho ảnh bản EN.
// Chỉ dùng cho ảnh trang đầu; dữ liệu thật của một trường thì giữ đúng chữ nhà trường đã nhập.
const BANG = [
  // Tên dài đứng trước tên ngắn nằm trong nó.
  ["Câu lạc bộ Nghiên cứu khoa học liên môn và Sáng tạo kỹ thuật dành cho học sinh khối 10, 11 và 12", "Interdisciplinary Science and Engineering Club for Grades 10 to 12"],
  ["Câu lạc bộ Nghiên cứu Khoa học Kỹ thuật và Khởi nghiệp Sáng tạo Học sinh Trung học", "Secondary Science, Engineering and Innovation Club"],
  ["Câu lạc bộ Nghiên cứu khoa học và Ứng dụng công nghệ thông tin trong đời sống học đường", "Science and School Technology Club"],
  ["Sinh hoạt hằng tuần, tập theo nhóm nhỏ, có biểu diễn cuối kỳ. Người mới được kèm từ đầu và không cần dụng cụ riêng trong tháng đầu tiên.", "Weekly practice in small groups with an end of term show. Beginners are coached from the start and need no equipment in the first month."],
  ["Tiếng Anh giao tiếp", "Conversational English"],
  ["Tranh biện tiếng Anh", "English Debate"],
  ["Tranh biện", "Debate"],
  ["Toán tư duy", "Math Thinking"],
  ["Văn học", "Literature"],
  ["Tình nguyện", "Volunteering"],
  ["Cầu lông", "Badminton"],
  ["Múa hiện đại", "Modern Dance"],
  ["Bóng rổ", "Basketball"],
  ["Bóng đá", "Football"],
  ["Cờ vua", "Chess"],
  ["Nhiếp ảnh", "Photography"],
  ["Làm phim", "Film Making"],
  ["Khiêu vũ", "Ballroom Dance"],
  ["Kịch", "Drama"],
  ["Mỹ thuật", "Art"],
  ["Đọc sách", "Book Club"],
  ["Làm vườn", "Gardening"],
  ["Học kỳ 1 năm 2026-2027", "Term 1, 2026-2027"],
  ["Học kỳ 1", "Term 1"],
  ["Thứ Hai", "Monday"],
  ["Thứ Ba", "Tuesday"],
  ["Thứ Năm", "Thursday"],
  ["Thứ Sáu", "Friday"],
  ["Nguyễn An", "Alex Nguyen"],
  ["Bùi Quang Huy", "Harry Bui"],
  ["Trần Bình", "Ben Tran"],
  ["Lê Chi", "Chloe Le"],
  ["Phạm Dũng", "Daniel Pham"],
  ["Hoàng Thị Minh Khuê", "Emma Hoang"],
  ["Hoàng Gia Bảo", "Finn Hoang"],
  ["Nhà thi đấu", "Sports Hall"],
];

export const sangTiengAnh = {
  bang: BANG,
  /** Chạy trong trang: thay chữ ở mọi nút chữ (dữ liệu mẫu có thể viết hoa đầu khác nhau nên so đúng từng cụm). */
  ham: (bang) => {
    const di = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = di.nextNode());) {
      let s = n.nodeValue.normalize("NFC");
      for (const [vi, en] of bang) s = s.split(vi.normalize("NFC")).join(en);
      if (s !== n.nodeValue) n.nodeValue = s;
    }
  },
  /** Chạy trong trang: chữ còn dấu tiếng Việt đang nhìn thấy trong khung chụp. */
  conSot: () => {
    const vn = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i, ra = [];
    const di = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = di.nextNode());) {
      const e = n.parentElement;
      if (!vn.test(n.nodeValue) || e.closest('[data-l="vi"], .chu-bong, script, style') || !e.checkVisibility({ visibilityProperty: true })) continue;
      const v = document.createRange();
      v.selectNodeContents(n);
      const o = v.getBoundingClientRect();
      if (o.height && o.bottom > 0 && o.top < innerHeight && o.left < innerWidth) ra.push(n.nodeValue.trim());
    }
    return ra;
  },
};
