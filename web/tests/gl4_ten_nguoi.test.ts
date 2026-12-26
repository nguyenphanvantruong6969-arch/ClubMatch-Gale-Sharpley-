// GL4: tên trên web không được bỏ trống khi trường đã có tên (dữ liệu MÔ PHỎNG, Data API giả).
import { describe, expect, it } from "vitest";
import { Rest } from "../src/lib/db/rest";
import { docChiTiet, docNguonXuat, ghepDauVaoXuat, type HocKy } from "../src/lib/hoc_ky/du_lieu";

const KY = { id: "t", org_id: "o", name: "HK", phase: "OPEN" } as HocKy;

/** Trả dòng theo bảng hoặc hàm; bảng không nêu thì rỗng; `loi` là những đường trả 404 (vd. hàm chưa có trong CSDL). */
const restGia = (du: Record<string, unknown>, loi: string[] = []) => new Rest({ url: "https://x.test/neondb" }, "a.b.c", (async (u: unknown) => {
  const url = String(u);
  const ten = /\/rest\/v1\/(?:rpc\/)?(\w+)/.exec(url)![1];
  if (loi.includes(ten)) return new Response(JSON.stringify({ code: "PGRST202" }), { status: 404 });
  if (ten === "membership") return new Response(JSON.stringify(url.includes("role=eq.club_staff") ? du.nhanSu ?? [] : du.membership ?? []));
  return new Response(JSON.stringify(du[ten] ?? []));
}) as never);

describe("Sổ nhập và lần xếp: họ tên học sinh", () => {
  const du = {
    membership: [
      { id: "m1", user_id: "u1", student_code: "HS01", class_name: "10A1" },
      { id: "m2", user_id: "u2", student_code: "HS02", class_name: "10A1" },
    ],
    profile: [{ user_id: "u2", full_name: "Tên Trong Hồ Sơ" }],
    roster_entry: [
      { claimed_by: "u1", full_name: "Tên Trong Danh Sách" },
      { claimed_by: "u2", full_name: "Tên Cũ Trong Danh Sách" },
    ],
  };
  it("lấy tên trong danh sách trường khi học sinh không có hồ sơ; có hồ sơ thì ưu tiên hồ sơ", async () => {
    const r = await docNguonXuat(restGia(du), KY);
    expect(ghepDauVaoXuat(r.data!).students.map((s) => s.name)).toEqual(["Tên Trong Danh Sách", "Tên Trong Hồ Sơ"]);
  });
});

describe("ô chọn giáo viên", () => {
  const du = { nhanSu: [{ user_id: "0fee7664-5af7-4168-8888-187e33def5de" }] };
  const uid = du.nhanSu[0].user_id;
  it("giáo viên không có hồ sơ tên thì hiện tên hoặc email do hàm ten_nhan_su trả", async () => {
    const rest = restGia({ ...du, ten_nhan_su: { ok: true, data: [{ user_id: uid, ten: "gv@vidu.test" }], errors: [] } });
    expect((await docChiTiet(rest, KY)).data?.giaoVien).toEqual([{ user_id: uid, name: "gv@vidu.test" }]);
  });
  it("CSDL chưa chạy migration thì trang vẫn mở, hiện 8 ký tự đầu như cũ", async () => {
    const r = await docChiTiet(restGia(du, ["ten_nhan_su"]), KY);
    expect(r.ok).toBe(true);
    expect(r.data?.giaoVien).toEqual([{ user_id: uid, name: "0fee7664" }]);
  });
});
