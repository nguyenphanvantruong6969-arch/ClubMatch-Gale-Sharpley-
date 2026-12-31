/** AU2: tên lớp sắp theo số, để 10A2 đứng trước 10A10. Lớp trống đứng đầu như thứ tự của cơ sở dữ liệu. */
export const soSanhLop = new Intl.Collator("vi", { numeric: true }).compare;
