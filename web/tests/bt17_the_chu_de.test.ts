// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import ChonChuDe from "../src/components/xem_truoc/ChonChuDe";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let goc: ReturnType<typeof createRoot> | null = null;
afterEach(() => { act(() => goc?.unmount()); document.body.innerHTML = ""; });

const tuyChon = [{ ma: "robot", ten: "Robot" }, { ma: "am_nhac", ten: "Âm nhạc" }];
const dung = (macDinh: string, daLuu: string) => {
  const hop = document.body.appendChild(document.createElement("div"));
  goc = createRoot(hop);
  act(() => goc!.render(h(ChonChuDe, { the: true, id: "cd-1", clubId: "1", nhan: "CLB Robot", macDinh, daLuu, chuaLuu: "Chưa lưu", chuaChon: "Chưa chọn", tuyChon })));
  return hop;
};

describe("BT17: mỗi câu lạc bộ một thẻ, hình đi cùng tên", () => {
  it("hình và tên cùng một hàng đầu thẻ; ô chọn đứng dưới và mang tên câu lạc bộ", () => {
    const hop = dung("robot", "robot");
    const dau = hop.querySelector(".cd-the > .cd-dau")!;
    expect(dau.querySelector("svg.hinh-cd")).not.toBeNull();
    expect(dau.querySelector("label")!.textContent).toBe("CLB Robot");
    expect(hop.querySelector<HTMLSelectElement>("select#cd-1")!.name).toBe("chu_de");
    expect(hop.querySelector<HTMLInputElement>('input[name="clb"]')!.value).toBe("1");
  });
  it("khác bản đã lưu (kể cả chủ đề gợi ý theo tên) thì ghi «Chưa lưu»; đúng bản đã lưu thì chỗ chừa sẵn mà ẩn", () => {
    const hop = dung("robot", "");
    const chu = hop.querySelector("#cd-1-moi")!;
    expect(chu.className).toBe("chip");
    const o = hop.querySelector<HTMLSelectElement>("select")!;
    expect(o.getAttribute("aria-describedby")).toBe("cd-1-moi");
    act(() => { o.value = ""; o.dispatchEvent(new Event("change", { bubbles: true })); });
    expect(chu.className).toBe("chip cd-an");
    expect(o.hasAttribute("aria-describedby")).toBe(false);
  });
  it("chữ trên trang gọi là biểu tượng, không gọi là chủ đề, ở cả hai thứ tiếng (Truong 27/12)", () => {
    expect(vi.hocKy.chuDe.tieuDe).toBe("Chọn biểu tượng cho câu lạc bộ");
    const chu = (m: typeof vi) => JSON.stringify([m.hocKy.chuDe, m.hocKy.chiTiet.daLuuChuDe, m.nhatKy.hanhDong.dat_chu_de_clb, m.nhatKy.cot.chu_de], (k, v) => v);
    expect(chu(vi)).not.toMatch(/[Cc]hủ đề/);
    expect(Object.values(en.hocKy.chuDe).filter((v) => typeof v === "string").join(" ")).not.toMatch(/topic/i);
  });
});
