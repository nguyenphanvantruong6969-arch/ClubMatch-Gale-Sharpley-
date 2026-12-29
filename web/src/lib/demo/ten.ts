/** TD1: tên hiển thị của học sinh mẫu theo ngôn ngữ. Dữ liệu (tệp mẫu của kiosk) giữ tên Việt, chỉ lớp hiển thị đổi. */
const TEN_EN: Record<string, string> = {
  An: "Alex", "Bình": "Ben", Chi: "Chloe", "Dũng": "Daniel", Giang: "Emma", "Hà": "Finn", Khoa: "Grace", Lan: "Henry",
  Mai: "Isla", Nam: "Jack", Oanh: "Kate", "Phúc": "Leo", "Quân": "Mia", "Rồng": "Noah",
};

/** Tên không có trong bảng (ví dụ "Bạn", "You") giữ nguyên. */
export const tenDemo = (ten: string, ngonNgu: string): string => (ngonNgu === "en" ? (TEN_EN[ten] ?? ten) : ten);
