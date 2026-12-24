/** TH1: `Rest` giả (dữ liệu MÔ PHỎNG, không đụng Neon) dùng chung cho test và kịch bản dựng trang. */
import type { Rest } from "../../src/lib/db/rest";

export type Cho = { day: string; club: string | null };
export type Canh = {
  phase: string;
  /** Học kỳ OPEN mới hơn (trang chủ hiện phần đăng ký, kết quả là của học kỳ cũ). */
  kyMoi?: boolean;
  cho?: Cho[];
  doi?: Cho[];
  loiMoi?: boolean | { id: string; club: string; day: string; het: string }[];
  vong2?: { day: string; daChon?: string[] } | null;
  lich?: { tu: string; den: string } | null;
  phong?: { club_id: string; ngay: string; dia_diem: string }[];
  thongBao?: number;
  /** BN1: buổi đã báo nghỉ theo câu lạc bộ. */
  nghi?: Record<string, { ngay: string; ly_do: string }[]>;
  tenClb?: Record<string, string>;
  /** Tên các lời gọi (bảng hoặc hàm) trả lỗi. */
  loi?: string[];
};

export const TEN_CLB: Record<string, string> = { c1: "Guitar", c2: "Bóng rổ", c3: "Tiếng Anh giao tiếp", c9: "Cờ vua" };
export const DAI = "Câu lạc bộ Nghiên cứu khoa học liên môn và Sáng tạo kỹ thuật dành cho học sinh khối 10, 11 và 12";
export const BUOI = [{ id: "d1", label: "Thứ Sáu", thu: 5, bat_dau: "15:30", ket_thuc: "17:00" }, { id: "d2", label: "Thứ Hai", thu: 1, bat_dau: "15:30", ket_thuc: "16:30" }, { id: "d3", label: "Thứ Tư", thu: 3, bat_dau: null, ket_thuc: null }];

export function restGia(k: Canh, goi: string[] = []): Rest {
  const ten = { ...TEN_CLB, ...k.tenClb };
  const cho = k.cho ?? [{ day: "d1", club: "c1" }];
  const hienTai = new Map(cho.map((x) => [x.day, x.club]));
  for (const d of k.doi ?? []) hienTai.set(d.day, d.club);
  const terms = [
    ...(k.kyMoi ? [{ id: "t2", phase: "OPEN", name: "Học kỳ 2 năm 2026-2027" }] : []),
    { id: "t1", phase: k.phase, name: "Học kỳ 1 năm 2026-2027" },
  ].map((t) => ({ ...t, org_id: "o", opens_at: null, closes_at: null, copied_from: null }));
  const clbKq = Object.fromEntries(cho.flatMap((x) => (x.club ? [[x.club, { name: ten[x.club], type: "LIMITED" }]] : [])));
  const bang: Record<string, unknown[]> = {
    organization: [{ id: "o", name: "Trường THPT Mẫu (dữ liệu giả)", slug: "thpt-mau", status: "active" }],
    term: terms,
    session_day: BUOI.map(({ id, label, thu }) => ({ id, label, weekday: thu })),
    allocation_result: [{ term_id: "t1" }],
    ket_qua_cong_bo: cho.map((x) => ({
      term_id: "t1", term_name: terms.at(-1)!.name, term_created_at: "2026-09-01", day_id: x.day, day_label: BUOI.find((b) => b.id === x.day)!.label,
      club_id: x.club, rank: 1, lottery_no: null, reason: "", lines: [], clb: clbKq, published_at: "2026-09-10", term: { phase: k.phase },
    })),
    seat_offer: (k.loiMoi === true ? [{ id: "o1", club: "c2", day: "d1", het: "2999-01-01T00:00:00Z" }] : k.loiMoi || []).map((o) => ({
      id: o.id, club_id: o.club, day_id: o.day, rank: 1, trang_thai: "cho", het_luc: o.het, created_at: "2026-09-11",
    })),
    placement_change: (k.doi ?? []).map((d, i) => ({ id: i + 1, day_id: d.day, club_id: d.club, ly_do: "admin_doi", at: "2026-09-12" })),
    club: Object.entries(ten).map(([id, name]) => ({ id, name, day_id: "d1", type: "LIMITED", description: "", room_capacity: null })),
  };
  const ok = (data: unknown) => Promise.resolve({ ok: true as const, data, errors: [] });
  const loi = () => Promise.resolve({ ok: false as const, data: null, errors: [{ code: "loi_chung", params: {} }] });
  const rpc: Record<string, () => unknown> = {
    lich_cua_toi: () => (k.lich === null ? loi() : ok({
      term: { id: "t1", name: "" }, org: { name: "", slug: "" }, ...(k.lich ?? { tu: "2026-09-01", den: "2027-05-31" }),
      muc: [...hienTai].flatMap(([day, club]) => {
        const b = BUOI.find((x) => x.id === day)!;
        return club ? [{ ...b, day_id: day, club_id: club, club_name: ten[club], vai: "hoc_sinh", nghi: k.nghi?.[club] ?? [] }] : [];
      }),
    })),
    buoi_toi_cua_toi: () => ok(k.phong ?? []),
    vong2_cua_toi: () => ok(k.vong2 ? { trang_thai: "mo", het_han: null, toi_da: 5, dang_mo: true, ngay: [{ day_id: k.vong2.day, label: "", clb: [], da_chon: k.vong2.daChon ?? [] }] } : null),
    thong_bao_clb_cua_toi: () => ok(Array.from({ length: k.thongBao ?? 0 }, (_, i) => ({ id: `n${i}`, da_xem: false }))),
    khao_sat_cua_toi: () => ok(null),
    viec_ban_can_su: () => ok([]),
    xem_truoc_clb: () => ok(null),
  };
  return {
    select: (t: string) => {
      goi.push(t);
      return k.loi?.includes(t) ? loi() : ok(bang[t] ?? []);
    },
    rpc: (t: string) => {
      goi.push(t);
      return k.loi?.includes(t) ? loi() : (rpc[t] ?? (() => ok(null)))();
    },
  } as unknown as Rest;
}
