/**
 * GG1 nhóm D: trang gọn. Với mỗi trang đã đổi: cái gì vẫn thấy ngay, cái gì gấp lại, không mất biểu mẫu hay đường dẫn,
 * và nhiều nhất một nút chính. Dữ liệu MÔ PHỎNG (tests/fixtures/gg1_d.ts), không đụng Neon.
 */
import "../scripts/soi/thiet_lap";
import { createElement, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import { datRest } from "../scripts/soi/gia";
import * as F from "./fixtures/gg1_d";

type Trang = (p: never) => Promise<ReactNode>;
async function ve(mod: Promise<{ default: unknown }>, them: Record<string, string> = {}): Promise<string> {
  const P = (await mod).default as Trang;
  const noi = await P({ params: Promise.resolve({ org: F.ORG.slug, ...them }), searchParams: Promise.resolve({}) } as never);
  // eslint-disable-next-line react/no-children-prop -- tệp .ts
  const { prelude } = await prerender(createElement(NextIntlClientProvider, { locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: vi as never, children: noi }));
  return (await new Response(prelude).text()).replace(/<!-- -->/g, "");
}
/** Phần thấy được khi chưa mở hàng nào: mỗi <details> chỉ còn <summary>. */
const thay = (h: string) => {
  let s = h;
  for (let cu = ""; cu !== s; ) {
    cu = s;
    s = s.replace(/<details(?![^>]*\sopen)[^>]*>\s*(<summary>(?:(?!<\/summary>)[\s\S])*<\/summary>)(?:(?!<details)[\s\S])*?<\/details>/g, "$1");
  }
  return s;
};
const dem = (h: string, x: string) => h.split(x).length - 1;
const chung = { organization: [F.ORG], term: [{ id: F.KY, org_id: F.ORG.id, name: "Học kỳ 1", phase: "APPEAL" }] };
const S = "../src/app/[locale]";

describe("GG1 kết quả của học sinh", () => {
  it("lý do, lời mời và số bốc thăm thấy ngay; việc phụ gấp lại; đủ đường dẫn và biểu mẫu", async () => {
    const b = F.bangKetQua({ vong2: true });
    datRest(b);
    const h = await ve(import(`${S}/s/[org]/ket-qua/page`));
    const t = thay(h);
    for (const s of ["Cầu lông", "Kết quả khi công bố", "Chọn câu lạc bộ vòng 2", "Chưa có chỗ ở buổi này", "Vì sao chưa vào nguyện vọng cao hơn", "Nhận chỗ", "trả lời trước", "412", "gửi đến", "Đang xem", "vắng không phép 2 trong 3 buổi", "Buổi đầu tiên ở phòng A204"]) expect(t, s).toContain(s);
    for (const s of ["Sai ở chỗ nào?", "Tự kiểm tra xem", "Tải lịch về máy", "Trả chỗ", "Cảm nhận về kết quả này thế nào?"]) {
      expect(h, s).toContain(s);
      expect(t, s).not.toContain(s);
    }
    for (const u of ["/vong-2", "/phu-huynh", "/phieu", "/su-kien", "/ho-so", "/ban-can-su", `/api/lich/${F.KY}`, "/tu-kiem/"]) expect(h, u).toContain(u);
    for (const n of ['name="nhan"', 'name="xac_nhan"', 'name="noi_dung"', 'name="gia_tri"']) expect(h, n).toContain(n);
    expect(dem(t, "btn-primary")).toBe(1);
    expect(t).toContain('id="danh-sach-cho"');
    expect(t.indexOf(">Cầu lông</h3>")).toBeLessThan(t.indexOf("Kết quả khi công bố"));
  });
});

describe("GG1 đăng ký", () => {
  it("không nhắc lại phiếu khi không có thử thách; hàng gọn một dòng, mô tả nằm trong «Chi tiết»; còn trạng thái chưa nộp", async () => {
    datRest({
      select: { ...chung, term: [{ id: F.KY, org_id: F.ORG.id, name: "Học kỳ 1", phase: "OPEN", closes_at: new Date(Date.now() + 5e8).toISOString() }], session_day: F.NGAY, club: F.CLB, challenge: [], club_demand: [] },
      rpc: { xem_truoc_clb: null },
    });
    const h = await ve(import(`${S}/s/[org]/page`));
    expect(h).not.toContain("viec-can-lam-tieu-de");
    expect(h).toContain("Phiếu chưa được nộp.");
    // NH3: hàng không còn mô tả, hình hay thanh chỗ; hạn chót kèm trạng thái đang mở; có dải nút ngày.
    expect(h).not.toMatch(/tile-desc gon|seat-bar|hinh-cd|dem-so/);
    expect(h).toContain('class="han-tt"');
    expect(dem(h.match(/<nav class="reg-ngay"[\s\S]*?<\/nav>/)?.[0] ?? "", "<button")).toBe(F.NGAY.length);
    // LB4: bước chọn gồm mọi buổi. Thứ Hai đứng đầu (xếp theo thứ, không theo vần), và câu lạc bộ nào cũng có mặt.
    const buoi = [...h.matchAll(/data-buoi="([^"]*)"/g)].map((m) => m[1]);
    expect(buoi[0]).toBe("d2");
    expect([...buoi].sort()).toEqual(F.NGAY.map((x) => x.id).sort());
    expect(dem(h.replaceAll("</chu-t></chu-n>", ""), "Chi tiết</span></button>")).toBe(F.CLB.length);
    expect(dem(h, "btn-primary")).toBeLessThanOrEqual(1);
  });
});

describe("GG1 các trang phụ của học sinh", () => {
  it("vòng 2: ô chọn theo trường, một nút chính, giữ lời cam kết", async () => {
    datRest({ select: { ...chung, ket_qua_cong_bo: F.ketQuaCongBo() }, rpc: { vong2_cua_toi: (a: { p_pham_vi?: string }) => (a.p_pham_vi ? F.DOI_CLB : F.VONG2), vong2_ket_qua_cua_toi: [] } });
    const h = await ve(import(`${S}/s/[org]/vong-2/page`));
    expect(dem(h, "btn-primary")).toBe(1);
    expect(dem(h, 'name="pham_vi"')).toBe(3);
    expect(h).toContain("Nộp là cam kết");
    expect(h).toContain("/ket-qua");
  });
  it("khảo sát: một nút chính cho mọi câu lạc bộ", async () => {
    datRest({ select: chung, rpc: { khao_sat_cua_toi: F.KHAO_SAT } });
    const h = await ve(import(`${S}/s/[org]/khao-sat/page`));
    expect(dem(h, "btn-primary")).toBe(1);
    expect(dem(h, 'name="hai_long"')).toBe(10);
  });
  it("ban cán sự: điểm danh thấy ngay, soạn thông báo gấp lại và ghi số chờ duyệt", async () => {
    datRest({ select: chung, rpc: { viec_ban_can_su: [{ club_id: F.CLB[3].id, club_name: "x" }], ban_can_su_clb: F.BAN } });
    const h = await ve(import(`${S}/s/[org]/ban-can-su/page`));
    const t = thay(h);
    expect(t).toContain("table-wrap bang-du");
    expect(t).toContain("1 chờ duyệt");
    // LB4: ô đổi ngày luôn hiện, đúng một ô.
    expect(dem(t, 'type="date"')).toBe(1);
    expect(h).toContain("bang-dd");
    expect(h).toContain("ten-phu");
    expect(t).not.toContain('name="tieu_de"');
    expect(h).toContain('name="tieu_de"');
    expect(h).toContain('name="nhap"');
    expect(dem(t, "btn-primary")).toBe(1);
  });
  it("thử thách: mỗi câu lạc bộ một hàng có đường vào", async () => {
    datRest({ select: { ...chung, challenge: F.THU_THACH, club: F.CLB, attempt: [] } });
    const h = await ve(import(`${S}/s/[org]/thu-thach/page`));
    expect(dem(h, 'class="list-row"')).toBe(3);
    for (const x of F.THU_THACH) expect(h).toContain(`/thu-thach/${x.id}`);
  });
  it("sự kiện, hồ sơ, phụ huynh: hai cột, giữ đủ biểu mẫu", async () => {
    datRest({ select: chung, rpc: { su_kien_cua_toi: F.SU_KIEN, ho_so_tham_gia_cua_toi: F.HO_SO, phu_huynh_cua_em: F.PHU_HUYNH_EM } });
    const sk = await ve(import(`${S}/s/[org]/su-kien/page`));
    expect(sk).toContain("cot-phu");
    expect(dem(sk, 'name="dang_ky"')).toBe(5);
    const hs = await ve(import(`${S}/s/[org]/ho-so/page`));
    expect(hs).toContain("cot-phu");
    expect(hs).toContain("không có trong bản in");
    const ph = await ve(import(`${S}/s/[org]/phu-huynh/page`));
    expect(ph).toContain("cot-phu");
    expect(dem(ph, 'name="phu_huynh"')).toBe(2);
    expect(dem(ph, "btn-primary")).toBe(1);
  });
});

describe("GG1 phụ huynh và thông báo", () => {
  it("kết quả của con thấy ngay; nhập mã và xoá dữ liệu gấp lại, giữ nguyên lời đồng ý", async () => {
    datRest({ rpc: { con_cua_toi: F.CON, con_co_the_xoa: [{ membership_id: "x", ten: "A", org_name: "B", yeu_cau: null }] } });
    const h = await ve(import(`${S}/parent/page`));
    const t = thay(h);
    expect(t).toContain("Hoàng Gia Bảo");
    expect(t).not.toContain('name="ma"');
    expect(h).toContain(vi.phuHuynh.nhap.dongY);
    expect(h).toContain('name="membership"');
    expect(dem(t, "btn-primary")).toBe(0);
  });
  it("chưa có con thì ô nhập mã mở sẵn", async () => {
    datRest({ rpc: { con_cua_toi: [], con_co_the_xoa: [] } });
    const t = thay(await ve(import(`${S}/parent/page`)));
    expect(t).toContain('name="ma"');
    expect(dem(t, "btn-primary")).toBe(1);
  });
  it("thông báo: không còn nút trên từng dòng, vẫn đánh dấu được", async () => {
    datRest({ rpc: { thong_bao_cua_toi: F.THONG_BAO } });
    const h = await ve(import(`${S}/notifications/page`));
    expect(dem(h, "btn-secondary")).toBe(1);
    expect(dem(h, 'name="id"')).toBe(4);
    for (const u of ["/ket-qua", "/vong-2", "/khao-sat", "/su-kien", "/ban-can-su", "/phu-huynh"]) expect(h, u).toContain(u);
  });
});
