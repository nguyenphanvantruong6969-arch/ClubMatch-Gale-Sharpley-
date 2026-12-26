// @vitest-environment jsdom
// AV1: trang cổng chỉ canh phiên khi được vẽ CÓ phiên, và không tự tải lại vòng tròn.
import { createElement } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let phien: unknown = { loi: "canDangNhap" };
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => phien }));

const { default: CanhPhien } = await import("@/components/CanhPhien");
const { default: CanhPhienKhiDaVao } = await import("@/components/CanhPhienKhiDaVao");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("chỉ canh khi trang được vẽ có phiên", () => {
  it("chưa đăng nhập: không có gì trên trang để tải lại", async () => {
    phien = { loi: "canDangNhap" };
    expect(await CanhPhienKhiDaVao()).toBeNull();
    phien = { loi: "chuaCauHinh" };
    expect(await CanhPhienKhiDaVao()).toBeNull();
  });
  it("đã đăng nhập: có canh", async () => {
    phien = { rest: {}, uid: "u", token: "t" };
    expect((await CanhPhienKhiDaVao())?.type).toBe(CanhPhien);
  });
});

describe("lúc nào thì hỏi", () => {
  const goi = vi.fn(async () => new Response(JSON.stringify({ phien: "con" })));
  let go: () => void;
  beforeEach(() => {
    goi.mockClear();
    vi.stubGlobal("fetch", goi);
    const hop = document.body.appendChild(document.createElement("div"));
    const goc = createRoot(hop);
    act(() => goc.render(createElement(CanhPhien)));
    go = () => act(() => goc.unmount());
  });
  afterEach(() => { go(); vi.unstubAllGlobals(); });
  const hienTrang = async (persisted: boolean) => {
    const e = new Event("pageshow") as Event & { persisted: boolean };
    Object.defineProperty(e, "persisted", { value: persisted });
    await act(async () => { window.dispatchEvent(e); });
  };

  it("mở trang bình thường (pageshow thường): không hỏi", async () => {
    await hienTrang(false);
    expect(goi).not.toHaveBeenCalled();
  });
  it("trang lấy lại từ bộ nhớ quay lui: hỏi", async () => {
    await hienTrang(true);
    expect(goi).toHaveBeenCalledTimes(1);
  });
});
