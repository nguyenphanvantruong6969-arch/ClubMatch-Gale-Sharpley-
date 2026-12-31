import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** AU4 (LG13): ở điện thoại, tên được phần rộng nhất; số phụ và nút đứng dưới, không chiếm cột riêng. */
const doc = (p: string) => readFileSync(p, "utf8");

describe("AU4: hai bảng không còn bị cắt ở điện thoại", () => {
  it("danh sách chờ: cột thao tác ẩn ở màn hẹp, thao tác xuống hàng riêng cả bề ngang", () => {
    const s = doc("src/app/[locale]/a/[org]/hoc-ky/[term]/danh-sach-cho/page.tsx");
    expect(s).toMatch(/<th scope="col" className="an-hep"><span className="visually-hidden">\{t\.giu\("cho\.cot\.thaoTac"\)\}/);
    expect(s).toContain('<td className="an-hep">{viec}</td>');
    expect(s).toContain('<tr className="hang-hep"><td colSpan={2}>{viec}</td></tr>');
  });
  it("trang phụ huynh: số có mặt và vắng nằm dưới tên câu lạc bộ ở màn hẹp", () => {
    const s = doc("src/app/[locale]/parent/page.tsx");
    expect(s.match(/className="cot-so[^"]* an-hep"/g)).toHaveLength(4);
    expect(s).toContain('className="ten-phu chi-hep"');
  });
});
