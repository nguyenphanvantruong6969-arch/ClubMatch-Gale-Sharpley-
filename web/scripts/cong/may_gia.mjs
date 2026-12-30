/**
 * Máy chủ giả cho `kiem-trang-cong.mjs`: đóng vai Neon Auth và Data API, để `next start` THẬT dựng được các trang sau đăng nhập.
 * Mọi dữ liệu là MÔ PHỎNG; không gọi ra ngoài. Người đăng nhập là giá trị cookie phiên, dạng `<vai>.<giai đoạn>` (vd. `student.OPEN`).
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import https from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";

const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const TRUONG = "thpt-mau", KY = uid(2);
const ORG = { id: uid(1), name: "Trường THPT Mẫu (dữ liệu giả)", slug: TRUONG, status: "active", email_domain: null, data_consent_signed_at: "2026-09-01T00:00:00Z" };
const NGAY = [{ id: uid(11), term_id: KY, label: "Thứ Sáu", weekday: 5 }, { id: uid(12), term_id: KY, label: "Thứ Hai", weekday: 1 }];
const TEN = ["Guitar", "Bóng rổ", "Câu lạc bộ Nghiên cứu khoa học liên môn và Sáng tạo kỹ thuật dành cho học sinh khối 10, 11 và 12", "Cờ vua", "Nhiếp ảnh", "Tranh biện"];
const CLB = TEN.map((name, i) => ({
  id: uid(100 + i), term_id: KY, day_id: NGAY[i % 2].id, name, description: "Sinh hoạt hằng tuần, tập theo nhóm nhỏ.", type: i === 3 ? "FREE" : i === 5 ? "SELECTIVE" : "LIMITED",
  capacity: i === 3 ? null : 30, room_capacity: null, min_members: 5, max_groups: 1, approved: true, setup_answers: {},
}));
/** BT1: hai câu lạc bộ cuối chưa có chủ đề, để thấy hình trung tính và phần gợi ý theo tên. */
const CHU_DE = ["guitar", "bong_ro", "khoa_hoc", "co_vua", null, null];
const GIOI_THIEU = { buoi_thuong_lam: "", can_chuan_bi: "", nguoi_phu_trach: "" };
const sau = (n) => new Date(Date.now() + n * 86_400_000).toISOString();
const VAI = { student: "student", teacher: "club_staff", admin: "school_admin" };

/** Mọi loại thông báo, hai dòng đầu chưa đọc: đúng lúc nút «Đánh dấu đã đọc hết» hiện ra. */
const THONG_BAO = {
  chua_doc: 2,
  muc: ["ket_qua_cong_bo", "bien_nhan_nop", "danh_sach_san_sang", "thong_bao_clb", "khieu_nai_moi", "su_kien_duyet"].map((kind, i) => ({
    id: uid(300 + i), kind, payload: { term_id: KY, event_id: uid(9) }, read_at: i < 2 ? null : "2026-09-10T00:00:00Z", created_at: `2026-09-${20 - i}T02:00:00Z`,
    term_name: "Học kỳ 1", org_slug: TRUONG, org_name: ORG.name,
  })),
};

/** Dòng nhật ký như trigger ghi thật: cả hàng của bảng, có cột kỹ thuật. */
const NHAT_KY = [
  { action: "insert", entity: "club", before: null, after: CLB[2] },
  { action: "update", entity: "membership", before: { student_code: "HS001", class_name: "10A1", created_at: "2026-09-01T02:03:04Z" }, after: { student_code: "HS002", class_name: "10A2", created_at: "2026-09-01T02:03:04Z" } },
  { action: "chuyen_giai_doan", entity: "term", before: { phase: "SETUP" }, after: { phase: "PRECHECK" } },
].map((d, i) => ({ id: 50 - i, actor_id: uid(7), entity_id: uid(20 + i), at: "2026-12-20T02:03:04Z", ...d }));

/** BT9: phiên `student.OPEN.danop` là học sinh đã nộp phiếu: hai câu lạc bộ mỗi buổi. */
const PHIEU_DA_NOP = () => ({
  registration: [{
    id: uid(400), term_id: KY, status: "submitted", submitted_at: sau(-1),
    preference: [[11, 100, 1, "GOLD"], [11, 102, 2, "SILVER"], [12, 101, 1, "GOLD"], [12, 103, 2]].map(([d, c, rank, medal]) => ({ day_id: uid(d), club_id: uid(c), rank, medal: medal ? [{ medal, is_default: true }] : [] })),
  }],
});

function bang({ vai, phase, them }) {
  const toi = { user_id: uid(7), org_id: ORG.id, role: VAI[vai], status: "active", joined_at: "2026-09-01", organization: ORG };
  const term = { id: KY, org_id: ORG.id, name: "Học kỳ 1 năm 2026-2027", phase, phase_changed_at: sau(-1), opens_at: sau(-2), closes_at: sau(5), copied_from: null, created_at: sau(-9) };
  return {
    select: {
      organization: [ORG], term: [term], session_day: NGAY, club: CLB, membership: [{ id: uid(9), ...toi }], audit_log: NHAT_KY,
      consent: ["tos", "privacy"].map((kind) => ({ kind, version: "2026-12-draft" })),
      club_demand: CLB.map((c, i) => ({ club_id: c.id, chosen: 10 + i * 9, capacity: c.capacity })),
      club_staff: CLB.slice(0, 3).map((c) => ({ club_id: c.id, user_id: uid(7) })),
      club_gioi_thieu: CLB.map((c, i) => ({ club_id: c.id, ...GIOI_THIEU, chu_de: CHU_DE[i] })),
      profile: [{ user_id: uid(7), full_name: "Lê Thu Hà" }],
      ...(them === "danop" ? PHIEU_DA_NOP() : {}),
    },
    rpc: {
      is_platform_admin: false,
      // SP2: trang đăng ký trường. Phiên `…REFUSED` có một đơn chưa được duyệt; gửi đơn mới thì trùng đường dẫn.
      don_dang_ky_cua_toi: { ok: true, errors: [], data: phase === "REFUSED" ? [{ id: uid(801), ten_truong: "THPT Mẫu", trang_thai: "tu_choi", ly_do_tu_choi: "Chưa xác minh được số điện thoại văn phòng.", org_slug: null, created_at: sau(-3) }] : [] },
      dang_ky_truong: { ok: false, data: null, errors: [{ code: "slug_da_dung", params: { slug: "thpt-mau" } }] },
      thong_bao_cua_toi: THONG_BAO,
      danh_dau_da_doc: { da_doc: 2 },
      dem_cho: { ok: true, errors: [], data: CLB.map((c, i) => ({ club_id: c.id, chosen: 10 + i * 9, capacity: c.capacity })) },
      kiem_tra_chuyen: { ok: true, data: {}, errors: [] },
      chuyen_giai_doan: ({ p_to }) => ({ ok: true, data: { phase: p_to }, errors: [] }),
      luu_dang_ky: { ok: true, data: {}, errors: [] },
      clb_diem_danh: { term, clb: CLB.slice(0, 3).map((c) => ({ id: c.id, name: c.name, day_id: c.day_id, so_em: 20, so_buoi: 3, can_xem: 0 })) },
      tien_do_dang_ky: { lop: ["10A1", "10A2", "11A1"].map((lop, i) => ({ lop, tong: 40, da_nop: 20 + i * 5, nhap: 6, chua_bat_dau: 14 - i * 5 })) },
      vong2_cua_toi: null, con_cua_toi: [], thong_bao_clb_cua_toi: [], phu_huynh_cua_em: { ma: [], phu_huynh: [] },
      xem_truoc_clb: vai === "student" && phase === "OPEN" ? { term, bat: true, buoi: NGAY, clb: CLB.map((c, i) => ({ ...c, ...GIOI_THIEU, quan_tam: false, chu_de: CHU_DE[i] })) } : null,
      dat_chu_de_clb: ({ p_club }) => ({ ok: true, data: { so: p_club.length }, errors: [] }),
      nhu_cau_clb: [], danh_sach_cho_duyet: ["Trần Minh Anh", "Nguyễn Hoàng Bảo Ngọc", "Lê Gia Huy"].map((name, i) => ({ id: uid(600 + i), role: i === 2 ? "club_staff" : "student", email: `nguoi${i}@truong.edu.vn`, name, created_at: sau(-1 - i) })),
      // LG11: sổ điểm danh của một câu lạc bộ, hai buổi đã ghi.
      diem_danh_clb: () => {
        const hoc_sinh = ["Trần Minh Anh", "Nguyễn Hoàng Bảo Ngọc", "Lê Gia Huy"].map((ten, i) => ({ membership_id: uid(500 + i), ten, ma: `HS00${i + 1}`, lop: "10A1", vang_gan_day: i }));
        const buoi = (n) => ({ id: uid(520 + n), ngay: sau(-7 * n).slice(0, 10), diem: Object.fromEntries(hoc_sinh.map((h, i) => [h.membership_id, i === n ? "vang" : "co_mat"])) });
        return { term, clb: { id: CLB[0].id, name: CLB[0].name, day_id: CLB[0].day_id, buoi: "Thứ Hai" }, hom_nay: sau(0).slice(0, 10), hoc_sinh, buoi_gan_day: [buoi(1), buoi(2)] };
      },
      diem_danh: { ok: true, data: { so_em: 3 }, errors: [] },
      danh_sach_chu_nhiem: [], viec_ban_can_su: [], lich_cua_toi: { term, tu: "2026-09-01", den: "2027-05-31", muc: [] },
    },
  };
}

/** Lọc `cột=eq.giá trị` như PostgREST, chỉ với cột mà dòng giả có. */
const loc = (ds, q) => ds.filter((d) => [...q].every(([k, v]) => !(k in d) || typeof d[k] === "object" || !v.startsWith("eq.") || String(d[k]) === v.slice(3)));

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");

/** Trả `{ env, thieu, dong }`: biến môi trường cho `next start`, các lời gọi chưa có dữ liệu giả, và hàm tắt máy. */
export async function moMayGia() {
  const thu = mkdtempSync(join(tmpdir(), "cong-"));
  const [khoa, chung] = [join(thu, "khoa.pem"), join(thu, "chung.pem")];
  // Ứng dụng chỉ nhận địa chỉ https nên máy giả dùng chứng chỉ tự ký, chỉ tiến trình `next start` của lần kiểm này tin nó.
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost", "-keyout", khoa, "-out", chung], { stdio: "ignore" });
  const thieu = new Set();
  const may = https.createServer({ key: readFileSync(khoa), cert: readFileSync(chung) }, async (req, res) => {
    let than = "";
    for await (const m of req) than += m;
    const url = new URL(req.url, "https://localhost");
    const tra = (v, ma = 200) => res.writeHead(ma, { "Content-Type": "application/json" }).end(JSON.stringify(v));
    if (url.pathname.includes("/auth/")) {
      const phien = /neon-auth\.session_token=([\w.]+)/.exec(req.headers.cookie ?? "")?.[1];
      if (!phien) return tra(null, 401);
      const het = Math.floor(Date.now() / 1000) + 900;
      if (url.pathname.endsWith("/token")) return tra({ token: `${b64({ alg: "none" })}.${b64({ sub: uid(7), email: "nguoi.dung@vidu.vn", exp: het, phien })}.x` });
      return tra({ session: { id: uid(8), userId: uid(7), token: phien, expiresAt: sau(1) }, user: { id: uid(7), email: "nguoi.dung@vidu.vn", name: "Người dùng mẫu" } });
    }
    const [vai, phase, them] = JSON.parse(Buffer.from((req.headers.authorization ?? "").split(".")[1] ?? "e30", "base64url").toString()).phien?.split(".") ?? [];
    if (!vai) return tra({ code: "401" }, 401);
    const [, loai, ten] = /\/rest\/v1\/(rpc\/)?(\w+)/.exec(url.pathname) ?? [];
    const co = bang({ vai, phase, them })[loai ? "rpc" : "select"];
    if (!(ten in co)) thieu.add(`${loai ?? ""}${ten}`);
    if (!loai) return tra(loc(co[ten] ?? [], url.searchParams));
    // Hàm chưa có dữ liệu giả trả lỗi có mã như hàm SQL thật (không bao giờ trả rỗng trơn), nên trang hiện trạng thái lỗi của nó.
    const v = ten in co ? co[ten] : { ok: false, data: null, errors: [{ code: "khong_tim_thay", params: {} }] };
    return tra(typeof v === "function" ? v(JSON.parse(than || "{}")) : v);
  });
  await new Promise((r) => may.listen(0, "127.0.0.1", r));
  const goc = `https://localhost:${may.address().port}/neondb`;
  return {
    thieu,
    dong: () => { may.closeAllConnections(); may.close(); },
    env: { NEON_AUTH_BASE_URL: `${goc}/auth`, NEON_AUTH_COOKIE_SECRET: "khoa-gia-chi-dung-khi-kiem-0123456789", NEON_DATA_API_URL: `${goc}/rest/v1`, NODE_EXTRA_CA_CERTS: chung },
  };
}
