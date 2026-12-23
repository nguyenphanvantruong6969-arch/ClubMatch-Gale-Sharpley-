"""BM2: quét MỌI hàm SECURITY DEFINER của schema public và app (test bảo vệ mới, không thay test cũ).

Với từng hàm (tìm trong pg_proc, nên hàm thêm sau này tự được quét):
  1. có `set search_path = ''`;
  2. vai `anonymous` và PUBLIC không có quyền EXECUTE, trừ danh sách cho phép ghi rõ lý do (CHO_ANON);
  3. gọi với vai `authenticated` của trường A (admin, học sinh, phụ trách CLB) trên id của trường B thì
     - kết quả không chứa dữ liệu của trường B: không chuỗi đánh dấu `BIMATB`, không số hạt giống của B,
       không id nào của B ngoài chính các id đã truyền vào;
     - không đổi dòng nào thuộc trường B (dấu vân tay các dòng của B trước và sau mỗi lần gọi giống nhau).
     Tham số sinh theo KIỂU đối số (uuid, uuid[], text, số, boolean, jsonb, date, text[]); với uuid, đoán loại id
     theo tên đối số (p_term → học kỳ, p_club → CLB, ...), không đoán được thì thử mọi loại id của B.

Dữ liệu: fixture W2 (O1 = trường A, O2 = trường B) + `_hat_du_lieu` gieo cho mỗi trường một bộ đủ các bảng
(học kỳ, CLB, phiếu, lần xếp, lời mời chỗ, khiếu nại, thử thách, bài làm, điểm danh, khảo sát, mã phụ huynh, ...).
Mọi lần gọi chạy trong một khối con của PL/pgSQL rồi bị huỷ, nên không lần gọi nào ảnh hưởng lần sau.
Dữ liệu MÔ PHỎNG.
"""
import itertools
import json
import re

import pytest

from test_w2_rls import ORG1, ORG2, U, pg  # noqa: F401

SCHEMAS = ("public", "app")
DAU = "BIMATB"            # chuỗi đánh dấu trong mọi ô chữ của trường B
NHAP = "NHAPVAO"          # chuỗi đánh dấu của đối số truyền vào (hàm trả lại đối số thì không tính là rò)
HAT_B = 987_654_321       # hạt giống bốc thăm của trường B
HAT_A = 123_456_789

# Hàm anonymous/PUBLIC được phép gọi, kèm lý do. Thêm hàm vào đây phải ghi lý do và được Truong duyệt.
CHO_ANON = {
    "app.uid()": "chỉ trả uid của chính phiên (null khi chưa đăng nhập); policy RLS gọi nó cho cả vai anonymous",
    "app.chi_doc_dang_bat()": "chỉ trả cờ bảo trì toàn hệ thống (A6); trigger chỉ-đọc chạy cả với anonymous",
    # BM4 (PR #132, chờ Truong duyệt): trang "Tự kiểm kết quả" công khai theo đường dẫn.
    "public.tu_kiem_ket_qua(p_term uuid)": "BM4: trả tên trường/học kỳ và mã cam kết; hạt giống + muối + băm kết quả chỉ sau "
                                           "khi công bố. Không có dữ liệu học sinh",
}

# Hàm CÔNG KHAI theo thiết kế: ai có đường dẫn cũng đọc được, nên trường A thấy phần công khai của trường B là đúng.
# Chỉ miễn khi kết quả chỉ chứa ĐÚNG các khoá trong CONG_KHAI_KHOA (thêm khoá mới thì quét lại bắt). Thêm vào đây phải được
# Truong duyệt.
CONG_KHAI = {
    "public.tu_kiem_ket_qua(p_term uuid)": "BM4 (PR #132, chờ Truong duyệt): trang tự kiểm kết quả công khai theo đường dẫn",
}
CONG_KHAI_KHOA = {"truong", "hoc_ky", "giai_doan", "cam_ket", "cam_ket_luc", "da_cong_bo", "hat_giong", "muoi",
                  "bam_ket_qua", "co_goi"}


def _khoa_data(kq):
    """Các khoá trong `data` của kết quả {ok, data, errors} (kết quả bọc trong mảng một phần tử)."""
    try:
        v = json.loads(kq)
    except ValueError:
        return {"<khong_doc_duoc>"}
    v = v[0] if isinstance(v, list) and v else v
    d = v.get("data") if isinstance(v, dict) else None
    return set(d) if isinstance(d, dict) else set()


# Hàm không gọi được theo cách chung, kèm lý do.
KHONG_GOI = {
    "app.don_json(a school_application)": "đối số là một DÒNG đã đọc sẵn (người gọi phải đọc được dòng đó); "
                                                 "hàm chỉ đổi dòng đó sang JSON",
}

ACTORS_A = ("a1", "s1", "c1")

# Hàm mà mọi đối số sinh tự động đều dừng ở kiểm dữ liệu vào (`du_lieu_sai`), kèm lý do. Hiện chưa có.
DUNG_O_KIEM_DAU_VAO: dict[str, str] = {}

# ------------------------------------------------------------------ id của từng trường
LOAI = ["term", "term_mo", "day", "club", "club2", "ms", "ms_admin", "ms_staff", "reg", "run", "offer", "appeal",
        "challenge", "question", "attempt", "session", "group", "plc", "notif", "app_id", "invite", "user_hs",
        "user_staff", "user_ph", "org", "roster"]
EXTRA = {1: {"staff": "00000000-0000-0000-0000-0000000a0c01", "ph": "00000000-0000-0000-0000-0000000a0f01"},
         2: {"staff": "00000000-0000-0000-0000-0000000b0c02", "ph": "00000000-0000-0000-0000-0000000b0f02"}}


def _id(loai, so):
    return "%08x-0000-4000-8000-%012d" % (0xB2000000 + so * 0x1000 + LOAI.index(loai), so)


def ids(so):
    d = {k: _id(k, so) for k in LOAI}
    d["org"] = ORG1 if so == 1 else ORG2
    d["user_hs"] = U["s1"] if so == 1 else U["s3"]
    d["user_admin"] = U["a1"] if so == 1 else U["a2"]
    d["user_staff"] = EXTRA[so]["staff"]
    d["user_ph"] = EXTRA[so]["ph"]
    return d


def _hat_du_lieu(so):
    """SQL gieo đủ bảng cho một trường (chạy với session_replication_role = replica: bỏ trigger kiểm và audit)."""
    d = ids(so)
    tag = DAU if so == 2 else "CUAA"
    d.update(tag=tag, hat=HAT_B if so == 2 else HAT_A, h64="%064d" % so,
             ma_moi=("B" if so == 2 else "A") * 9 + str(so), ma_ph=("BBBBBBB" if so == 2 else "AAAAAAA") + str(so + 1),
             slug="tr" + tag.lower())
    return """
insert into auth.users (id, email) values ('%(user_staff)s', '%(tag)s.staff@t.test'), ('%(user_ph)s', '%(tag)s.ph@t.test');
insert into public.profile (user_id, full_name, dob_year) values
  ('%(user_staff)s', '%(tag)s nguoi phu trach', 1990), ('%(user_ph)s', '%(tag)s phu huynh', 1980);
update public.profile set full_name = '%(tag)s hoc sinh' where user_id = '%(user_hs)s';
update public.profile set full_name = '%(tag)s quan tri' where user_id = '%(user_admin)s';
update public.organization set settings = '{"ghi_chu": "%(tag)s"}' where id = '%(org)s';
update public.membership set id = '%(ms)s', class_name = '%(tag)s-10A' where org_id = '%(org)s' and user_id = '%(user_hs)s';
update public.membership set id = '%(ms_admin)s' where org_id = '%(org)s' and user_id = '%(user_admin)s';
insert into public.membership (id, org_id, user_id, role, status, class_name) values
  ('%(ms_staff)s', '%(org)s', '%(user_staff)s', 'club_staff', 'active', null),
  (gen_random_uuid(), '%(org)s', '%(user_ph)s', 'parent', 'active', null);
insert into public.guardian_link (parent_user_id, student_user_id, org_id, verified_at)
  values ('%(user_ph)s', '%(user_hs)s', '%(org)s', now()) on conflict do nothing;
insert into public.homeroom_class (org_id, user_id, class_name) values ('%(org)s', '%(user_staff)s', '%(tag)s-10A');
insert into public.roster_entry (id, org_id, email, full_name, class_name, student_code, created_by) values
  ('%(roster)s', '%(org)s', lower('%(tag)s.ds@t.test'), '%(tag)s danh sach', '%(tag)s-10A', '%(tag)s01', '%(user_admin)s');
insert into public.invite (id, org_id, role, code, created_by) values ('%(invite)s', '%(org)s', 'student', '%(ma_moi)s', '%(user_admin)s');
insert into public.parent_link_code (id, org_id, student_user_id, ma, het_han) values
  ('%(plc)s', '%(org)s', '%(user_hs)s', '%(ma_ph)s', now() + interval '7 days');
insert into public.term (id, org_id, name, phase, opens_at, closes_at, engine_config, allocation_done_at) values
  ('%(term)s', '%(org)s', '%(tag)s hoc ky cong bo', 'PUBLISHED', now() - interval '60 days', now() - interval '30 days',
   '{"ghi_chu": "%(tag)s"}', now() - interval '25 days'),
  ('%(term_mo)s', '%(org)s', '%(tag)s hoc ky dang mo', 'OPEN', now() - interval '1 day', now() + interval '7 days', '{}', null);
insert into public.term_lottery (term_id, org_id, seed, locked_at) values
  ('%(term)s', '%(org)s', %(hat)s, now() - interval '30 days'), ('%(term_mo)s', '%(org)s', %(hat)s, now());
insert into public.term_calendar (term_id, org_id, tu, den) values ('%(term)s', '%(org)s', current_date - 20, current_date + 60);
insert into public.session_day (id, term_id, label, weekday) values ('%(day)s', '%(term)s', '%(tag)s thu hai', 1);
insert into public.day_time (day_id, term_id, thu, bat_dau, ket_thuc) values ('%(day)s', '%(term)s', 1, '14:00', '15:30');
insert into public.club (id, term_id, day_id, name, description, type, capacity, approved, setup_answers, created_by) values
  ('%(club)s', '%(term)s', '%(day)s', '%(tag)s CLB robot', '%(tag)s mo ta', 'SELECTIVE', 10, true, '{"x": "%(tag)s"}', '%(user_admin)s'),
  ('%(club2)s', '%(term)s', '%(day)s', '%(tag)s CLB co vua', '%(tag)s mo ta', 'LIMITED', 5, true, '{}', '%(user_admin)s');
insert into public.club_staff (club_id, user_id) values ('%(club)s', '%(user_staff)s');
insert into public.club_goc (id, org_id, name) values ('%(club)s', '%(org)s', '%(tag)s CLB goc');
update public.club set goc_id = '%(club)s' where id = '%(club)s';
insert into public.club_ban_giao (org_id, goc_id, club_id, term_name, author_id, viec_tot)
  values ('%(org)s', '%(club)s', '%(club)s', '%(tag)s hoc ky', '%(user_staff)s', '%(tag)s ghi chu');
insert into public.registration (id, term_id, membership_id, status, submitted_at) values
  ('%(reg)s', '%(term)s', '%(ms)s', 'submitted', now() - interval '40 days');
insert into public.preference (registration_id, term_id, day_id, club_id, rank) values
  ('%(reg)s', '%(term)s', '%(day)s', '%(club)s', 1), ('%(reg)s', '%(term)s', '%(day)s', '%(club2)s', 2);
insert into public.medal (registration_id, term_id, day_id, club_id, medal, is_default) values
  ('%(reg)s', '%(term)s', '%(day)s', '%(club)s', 'GOLD', false);
insert into public.reserve_group (id, term_id, name) values ('%(group)s', '%(term)s', '%(tag)s nhom uu tien');
insert into public.reserve_member (group_id, term_id, membership_id) values ('%(group)s', '%(term)s', '%(ms)s');
insert into public.allocation_run (id, org_id, term_id, seed, input_hash, result_hash, stats, dau_van_tay, created_by, chosen_at) values
  ('%(run)s', '%(org)s', '%(term)s', %(hat)s, '%(h64)s', '%(h64)s', '{"ghi_chu": "%(tag)s"}', '%(h64)s', '%(user_admin)s', now() - interval '26 days');
insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines) values
  ('%(run)s', '%(term)s', '%(ms)s', '%(day)s', '%(club)s', 1, 'T1', 1, 7, '%(tag)s ly do', '["%(tag)s dong"]');
insert into public.seat_offer (id, term_id, org_id, club_id, day_id, membership_id, rank, waitlist_pos, trang_thai, het_luc) values
  ('%(offer)s', '%(term)s', '%(org)s', '%(club2)s', '%(day)s', '%(ms)s', 2, 1, 'cho', now() + interval '2 days');
insert into public.placement_change (term_id, membership_id, day_id, club_id, rank, ly_do, offer_id) values
  ('%(term)s', '%(ms)s', '%(day)s', '%(club)s', 1, 'nhan_loi_moi', '%(offer)s');
insert into public.appeal (id, term_id, org_id, membership_id, day_id, loai, noi_dung) values
  ('%(appeal)s', '%(term)s', '%(org)s', '%(ms)s', '%(day)s', 'diem_sai', '%(tag)s noi dung khieu nai dai');
insert into public.result_feedback (term_id, org_id, membership_id, hai_long, hieu, cong_bang) values ('%(term)s', '%(org)s', '%(ms)s', 1, 2, 3);
insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai, nhan_xet) values
  ('%(term)s', '%(org)s', '%(ms)s', '%(club)s', 4, true, '%(tag)s nhan xet');
insert into public.attendance_session (id, term_id, club_id, ngay, created_by) values ('%(session)s', '%(term)s', '%(club)s', current_date - 3, '%(user_staff)s');
insert into public.attendance_mark (session_id, term_id, club_id, membership_id, trang_thai, set_by) values
  ('%(session)s', '%(term)s', '%(club)s', '%(ms)s', 'vang', '%(user_staff)s');
insert into public.challenge (id, club_id, kind, title, duration_sec, per_question_sec, pass_mark, opens_at, closes_at, mix, created_by) values
  ('%(challenge)s', '%(club)s', 'QUIZ', '%(tag)s bai thi', 600, 60, 5, now() - interval '50 days', now() + interval '10 days', '{}', '%(user_staff)s');
insert into public.question (id, challenge_id, kind, body, difficulty, points, sort) values
  ('%(question)s', '%(challenge)s', 'mcq', '{"text": "%(tag)s cau hoi", "options": ["%(tag)s1", "%(tag)s2"]}', 'easy', 1, 1);
insert into public.question_key (question_id, answer_key) values ('%(question)s', '{"correct": "%(tag)s1"}');
insert into public.attempt (id, challenge_id, membership_id, attempt_no, deadline_at, submitted_at, question_order, flags) values
  ('%(attempt)s', '%(challenge)s', '%(ms)s', 1, now() + interval '1 day', now() - interval '45 days', array['%(question)s'::uuid], '{"x": "%(tag)s"}');
insert into public.answer (attempt_id, question_id, response, auto_score) values ('%(attempt)s', '%(question)s', '{"chon": "%(tag)s1"}', 1);
insert into public.score (challenge_id, membership_id, final_score, source) values ('%(challenge)s', '%(ms)s', 7, 'auto');
insert into public.grader_assignment (attempt_id, slot, grader_user_id, score) values ('%(attempt)s', 1, '%(user_staff)s', 7);
insert into public.notification (id, user_id, org_id, kind, payload) values
  ('%(notif)s', '%(user_hs)s', '%(org)s', 'x', '{"x": "%(tag)s"}');
insert into public.school_application (id, applicant_id, ten_truong, slug, tinh, chuc_vu, so_hoc_sinh, ghi_chu) values
  ('%(app_id)s', '%(user_ph)s', '%(tag)s truong moi', '%(slug)s', '%(tag)s tinh', '%(tag)s hieu truong', 500, '%(tag)s ghi chu');
insert into public.consent (user_id, org_id, kind, version, ip_hash) values ('%(user_ph)s', '%(org)s', 'parent', 'v1', '%(tag)s');
insert into public.audit_log (org_id, actor_id, action, entity, entity_id, after) values
  ('%(org)s', '%(user_admin)s', '%(tag)s', 'term', '%(term)s', '{"x": "%(tag)s"}');
""" % d


# ------------------------------------------------------------------ đối số theo kiểu + tên
DOAN = [  # (mẫu tên đối số, loại id); dò theo thứ tự
    (r"term|^t$|src", ("term", "term_mo")), (r"club|^c$", ("club", "club2")), (r"org", ("org",)),
    (r"ms|mid|^m$|membership", ("ms",)), (r"day", ("day",)), (r"run", ("run",)), (r"offer", ("offer",)),
    (r"attempt|^a$", ("attempt",)), (r"challenge|^ch$", ("challenge",)), (r"question|^q$", ("question",)),
    (r"reg", ("reg",)), (r"^g$|group", ("group",)),
    (r"user|uid|student|parent|target|^u$", ("user_hs", "user_staff", "user_ph", "user_admin")),
]
MOI_LOAI = ["term", "term_mo", "club", "club2", "org", "ms", "ms_admin", "ms_staff", "day", "run", "offer", "attempt",
            "challenge", "question", "reg", "group", "appeal", "notif", "plc", "app_id", "session", "invite", "roster",
            "user_hs", "user_ph", "user_staff", "user_admin"]
TOI_DA_TO_HOP = 60


def _loai_uuid(ten):
    t = ten.lower().removeprefix("p_")
    for mau, loai in DOAN:
        if re.search(mau, t):
            return list(loai)
    return MOI_LOAI


def _gia_tri(kieu, ten, b):
    """Danh sách giá trị SQL thử cho một đối số không phải uuid."""
    t = ten.lower()
    if kieu == "uuid[]":
        # mảng ngắn theo tên đối số (vd. danh sách CLB, tối đa 5) để qua bước kiểm độ dài, và mảng đủ mọi loại id
        return ["array[%s]::uuid[]" % ", ".join("'%s'" % b[k] for k in _loai_uuid(ten)[:5]),
                "array[%s]::uuid[]" % ", ".join("'%s'" % b[k] for k in MOI_LOAI)]
    if kieu == "text[]":
        return ["array['school_admin','club_staff','homeroom','student','parent']::text[]", "array['%s-10A']" % NHAP]
    if kieu == "text":
        if re.search(r"ma$|code", t):
            # Mã mời / mã phụ huynh là GIẤY PHÉP: ai cầm mã thật thì được vào trường đó (đúng thiết kế), nên chỉ thử
            # mã đúng dạng nhưng không tồn tại; phải không đổi dòng nào của trường B.
            return ["'%s'" % ("C" * 9 + "2"), "'CCCCCCC3'"]
        if "pham_vi" in t:
            # T1-5: phạm vi vòng 2; giá trị khác bị từ chối (du_lieu_sai) trước bước kiểm quyền, nên thử cả hai phạm vi thật
            return ["'chua_co_cho'", "'doi_clb'"]
        if "slug" in t:
            return ["'o2'", "'tr%s'" % DAU.lower()]
        # NF3: máy nhận thông báo đẩy (đúng dạng để đi qua kiểm dữ liệu vào và tới phần ghi).
        if "endpoint" in t:
            return ["'https://fcm.googleapis.com/fcm/send/%s-1234567890'" % NHAP]
        if "p256dh" in t:
            return ["'B%s'" % ("a" * 86)]
        if re.search(r"(^|_)auth$", t):
            return ["'%s'" % ("c" * 22)]
        if re.search(r"_to$|phase", t):
            return ["'PUBLISHED'", "'OPEN'"]
        if "trang_thai" in t:
            return ["'cho'", "'dang_xem'", "'chap_nhan'", "'tu_choi'"]
        if re.search(r"cau$", t):
            return ["'hai_long'"]
        if "loai" in t:
            return ["'diem_sai'"]
        if re.search(r"tra_loi|noi_dung|ly_do|nhan_xet|ghi_chu", t):
            return ["'Noi dung %s du dai de qua kiem tra'" % NHAP]
        if "kind" in t:
            return ["'ma_moi'"]
        if "name" in t:
            return ["'o2'"]
        return ["'%s-10A'" % NHAP, "'x'"]
    if kieu in ("numeric", "real", "double precision"):
        return ["1"]
    if kieu == "interval":
        return ["'1 day'"]
    if kieu in ("integer", "smallint", "bigint"):
        return ["100"] if re.search(r"gioi_han|toi_da", t) else ["1"]
    if kieu == "boolean":
        return ["true", "false"]
    if kieu == "jsonb":
        if "rows" in t:
            return ["'[]'::jsonb"]
        return ["'{}'::jsonb"]
    if kieu == "date":
        return ["current_date"]
    if kieu.startswith("time"):
        return ["now()"]
    return None


def _to_hop(args, b):
    """Các bộ đối số (chuỗi SQL) để gọi một hàm; None nếu có kiểu không sinh được."""
    lua_chon = []
    for ten, kieu in args:
        if kieu == "uuid":
            lua_chon.append(["'%s'::uuid" % b[k] for k in _loai_uuid(ten)])
        else:
            v = _gia_tri(kieu, ten, b)
            if v is None:
                return None
            lua_chon.append(["%s::%s" % (x, kieu) if not x.endswith("]") and "::" not in x else x for x in v])
    out = list(itertools.islice(itertools.product(*lua_chon), TOI_DA_TO_HOP))
    # Mỗi giá trị của mỗi đối số xuất hiện ít nhất một lần (tích Descartes bị cắt có thể bỏ sót).
    mac_dinh = [c[0] for c in lua_chon]
    for i, cs in enumerate(lua_chon):
        for v in cs:
            out.append(tuple(mac_dinh[:i] + [v] + mac_dinh[i + 1:]))
    # Thêm: mọi uuid cùng một loại (bắt hàm có tên đối số chung chung như `id`).
    so_uuid = sum(1 for _, k in args if k == "uuid")
    if so_uuid:
        for loai in MOI_LOAI:
            out.append(tuple("'%s'::uuid" % b[loai] if k == "uuid" else mac_dinh[i] for i, (_, k) in enumerate(args)))
    return list(dict.fromkeys(out))


# ------------------------------------------------------------------ dữ liệu từ pg_proc
DANH_SACH = """
select json_agg(json_build_object(
  'ten', n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
  'goi', quote_ident(n.nspname) || '.' || quote_ident(p.proname),
  'oid', p.oid::int,
  'tra', pg_get_function_result(p.oid),
  'tap', p.proretset,
  'args', (select coalesce(json_agg(json_build_array(coalesce(p.proargnames[i], '$' || i), format_type(t, null)) order by i), '[]')
           from unnest(p.proargtypes::oid[]) with ordinality as x(t, i)),
  'path', coalesce(array_to_string(p.proconfig, ','), ''),
  'anon', has_function_privilege('anonymous', p.oid, 'EXECUTE'),
  'pub', exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                 where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
  'auth', has_function_privilege('authenticated', p.oid, 'EXECUTE')) order by 1)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where p.prosecdef and n.nspname in ('public', 'app');
"""


@pytest.fixture(scope="module")
def ham(pg):  # noqa: F811
    rc, out, err = pg.psql(DANH_SACH, migration=True)
    assert rc == 0, err
    return json.loads(out)


@pytest.fixture(scope="module")
def du_lieu(pg):  # noqa: F811
    sql = "set session_replication_role = replica;\n" + _hat_du_lieu(1) + _hat_du_lieu(2) + "set session_replication_role = origin;"
    rc, _, err = pg.psql(sql)  # auth.users -> neon_auth."user" (chuyen_doi)
    assert rc == 0, err
    rc, _, err = pg.psql(HO_TRO, migration=True)
    assert rc == 0, err
    return pg


# Dấu vân tay các dòng của trường B (đặt ở schema riêng, KHÔNG thuộc public/app nên không bị quét).
HO_TRO = """
create schema if not exists bm2_kiem;
create or replace function bm2_kiem.dong_b(p_org uuid) returns text
language plpgsql security definer set search_path = '' as $f$
declare r record; v text := ''; d text; dk text[];
begin
  for r in select c.relname, array_agg(a.attname::text) cot from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
           join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
           where n.nspname = 'public' and c.relkind = 'r' group by c.relname order by c.relname loop
    dk := '{}';
    if 'org_id' = any (r.cot) then dk := dk || format('org_id = %L', p_org); end if;
    if 'term_id' = any (r.cot) then dk := dk || format('term_id in (select id from public.term where org_id = %L)', p_org); end if;
    if 'membership_id' = any (r.cot) then dk := dk || format('membership_id in (select id from public.membership where org_id = %L)', p_org); end if;
    if 'club_id' = any (r.cot) then dk := dk || format('club_id in (select c.id from public.club c join public.term t on t.id = c.term_id where t.org_id = %L)', p_org); end if;
    if 'attempt_id' = any (r.cot) then dk := dk || format('attempt_id in (select a.id from public.attempt a join public.membership m on m.id = a.membership_id where m.org_id = %L)', p_org); end if;
    if 'challenge_id' = any (r.cot) then dk := dk || format('challenge_id in (select h.id from public.challenge h join public.club c on c.id = h.club_id join public.term t on t.id = c.term_id where t.org_id = %L)', p_org); end if;
    if 'question_id' = any (r.cot) then dk := dk || format('question_id in (select q.id from public.question q join public.challenge h on h.id = q.challenge_id join public.club c on c.id = h.club_id join public.term t on t.id = c.term_id where t.org_id = %L)', p_org); end if;
    if 'registration_id' = any (r.cot) then dk := dk || format('registration_id in (select g.id from public.registration g join public.term t on t.id = g.term_id where t.org_id = %L)', p_org); end if;
    if 'session_id' = any (r.cot) then dk := dk || format('session_id in (select s.id from public.attendance_session s join public.term t on t.id = s.term_id where t.org_id = %L)', p_org); end if;
    if 'group_id' = any (r.cot) then dk := dk || format('group_id in (select g.id from public.reserve_group g join public.term t on t.id = g.term_id where t.org_id = %L)', p_org); end if;
    if 'day_id' = any (r.cot) then dk := dk || format('day_id in (select s.id from public.session_day s join public.term t on t.id = s.term_id where t.org_id = %L)', p_org); end if;
    if 'user_id' = any (r.cot) then dk := dk || format('user_id in (select user_id from public.membership where org_id = %L)', p_org); end if;
    if r.relname = 'organization' then dk := dk || format('id = %L', p_org); end if;
    if r.relname = 'school_application' then dk := dk || format('applicant_id in (select user_id from public.membership where org_id = %L)', p_org); end if;
    -- MD4: bộ đếm lượt vào bằng mã; dòng 'truong' có khoa = id trường, dòng 'ip'/'toan_cuc' là của cả nền tảng.
    if r.relname = 'lan_thu_ma_dang_nhap' then dk := dk || format('loai = %L and khoa = %L', 'truong', p_org::text); end if;
    if r.relname = 'guardian_link' then dk := dk || format('student_user_id in (select user_id from public.membership where org_id = %L)', p_org); end if;
    if cardinality(dk) = 0 then
      -- Bảng mới không nối được về trường nào: phải khai báo ở đây, không được bị bỏ qua lặng lẽ.
      -- Bảng của cả nền tảng (không thuộc trường nào): cờ bảo trì, hạn mức thư, nhật ký dọn dữ liệu LT1.
      if r.relname in ('app_setting', 'email_quota', 'lan_don_du_lieu') then continue; end if;
      raise exception 'BM2: bang public.% khong noi duoc ve truong; them dieu kien vao bm2_kiem.dong_b', r.relname;
    end if;
    execute format('select coalesce(string_agg(t::text, %L order by t::text), %L) from public.%I t where %s',
                   '|', '', r.relname, array_to_string(dk, ' or ')) into d;
    v := v || r.relname || ':' || d || ';';
  end loop;
  select v || 'neon_auth.user:' || coalesce(string_agg(u::text, '|' order by u::text), '') into v
    from neon_auth."user" u where u.id in (select user_id from public.membership where org_id = p_org);
  return v;
end $f$;
create or replace function bm2_kiem.dau_van_tay_b(p_org uuid) returns text
language sql security definer set search_path = '' as $f$ select md5(bm2_kiem.dong_b(p_org)) $f$;
revoke all on function bm2_kiem.dong_b(uuid), bm2_kiem.dau_van_tay_b(uuid) from public;
grant usage on schema bm2_kiem to authenticated;
grant execute on function bm2_kiem.dau_van_tay_b(uuid) to authenticated;

-- Gọi một danh sách câu lệnh với vai authenticated + uid, mỗi câu trong khối con bị huỷ ngay sau khi đọc kết quả.
create or replace function bm2_kiem.goi(p_uid uuid, p_org_b uuid, p_cau text[]) returns jsonb
language plpgsql as $f$
declare c text; kq text; ra jsonb := '[]'; truoc text; sau text;
begin
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
  perform set_config('role', 'authenticated', true);
  foreach c in array p_cau loop
    begin
      truoc := bm2_kiem.dau_van_tay_b(p_org_b);
      execute c into kq;
      sau := bm2_kiem.dau_van_tay_b(p_org_b);
      ra := ra || jsonb_build_array(jsonb_build_object('c', c, 'kq', kq, 'doi', truoc is distinct from sau));
      raise exception using errcode = 'P0BM2';
    exception
      when sqlstate 'P0BM2' then null;
      when others then ra := ra || jsonb_build_array(jsonb_build_object('c', c, 'loi', sqlstate));
    end;
  end loop;
  perform set_config('role', 'none', true);
  return ra;
end $f$;
"""


def _cau_goi(h, bo):
    lenh = "%s(%s)" % (h["goi"], ", ".join(bo))
    if h["tra"] == "void":
        return "select %s::text" % lenh
    return "select coalesce(jsonb_agg(to_jsonb(t))::text, '[]') from %s as t" % lenh


def _ids_trong(s):
    return set(re.findall(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", s or ""))


# ------------------------------------------------------------------ 1 + 2: cấu trúc
def test_co_du_ham_de_quet(ham):
    assert len(ham) >= 100, "chỉ thấy %d hàm SECURITY DEFINER: fixture chưa nạp hết migration?" % len(ham)


def test_moi_ham_definer_ghim_search_path_rong(ham):
    thieu = [h["ten"] for h in ham if 'search_path=""' not in h["path"].split(",")]
    assert not thieu, "hàm SECURITY DEFINER thiếu `set search_path = ''`: " + ", ".join(thieu)


def test_khong_cap_execute_cho_anonymous_hay_public(ham):
    sai = [h["ten"] for h in ham if (h["anon"] or h["pub"]) and h["ten"] not in CHO_ANON]
    assert not sai, "hàm SECURITY DEFINER gọi được bởi anonymous/PUBLIC (không có trong CHO_ANON): " + ", ".join(sai)


def test_danh_sach_cho_phep_khong_cu(ham):
    co = {h["ten"] for h in ham}
    cu = [k for k in list(CHO_ANON) + list(KHONG_GOI) if k not in co]
    assert not cu, "danh sách cho phép trỏ tới hàm không còn: " + ", ".join(cu)


# ------------------------------------------------------------------ 3: không rò trường B
def _bi_mat_b(pg):  # noqa: F811
    """Mọi uuid trong các dòng của trường B, cùng mã mời / mã phụ huynh của B (đọc thẳng từ CSDL)."""
    rc, out, err = pg.psql("select bm2_kiem.dong_b('%s');" % ORG2, migration=True)
    assert rc == 0, err
    rc, ma, err = pg.psql("select code from public.invite where org_id = '%s' union all "
                          "select ma from public.parent_link_code where org_id = '%s';" % (ORG2, ORG2), migration=True)
    assert rc == 0, err
    return _ids_trong(out), [m for m in ma.split() if m]


def _quet(pg, ham, actor):  # noqa: F811
    b = ids(2)
    id_b, ma_b = _bi_mat_b(pg)
    assert len(id_b) > 30 and len(ma_b) >= 3, (len(id_b), ma_b)
    cau, nguon, bo_qua = [], [], []
    for h in ham:
        if h["tra"] == "trigger" or not h["auth"] or h["ten"] in KHONG_GOI:
            continue
        to_hop = _to_hop([tuple(a) for a in h["args"]], b)
        if to_hop is None:
            bo_qua.append(h["ten"])
            continue
        for bo in to_hop:
            cau.append(_cau_goi(h, bo))
            nguon.append((h, bo))
    assert not bo_qua, "không sinh được đối số cho (thêm kiểu vào _gia_tri): " + ", ".join(bo_qua)
    mang = "array[%s]::text[]" % ", ".join("$q$%s$q$" % c for c in cau)
    rc, out, err = pg.psql("select bm2_kiem.goi('%s', '%s', %s)::text;" % (U[actor], ORG2, mang), migration=True)
    assert rc == 0, err[-2000:]
    ket_qua = json.loads(out)
    assert len(ket_qua) == len(cau)
    ro, doi = [], []
    chi_du_lieu_sai = {}
    so_chay = 0
    for (h, bo), r in zip(nguon, ket_qua):
        ten = h["ten"]
        chi_du_lieu_sai.setdefault(ten, True)
        if "loi" in r:
            continue
        so_chay += 1
        kq = r.get("kq") or ""
        if '"du_lieu_sai"' not in kq:
            chi_du_lieu_sai[ten] = False
        la = (_ids_trong(kq) & id_b) - _ids_trong(" ".join(bo))
        # Hàm vị từ (một giá trị) nhận id của B: chỉ được trả false / null, không lộ dù một bit.
        mot_bit = (any("::uuid" in x for x in bo) and h["tra"] in ("boolean", "text", "uuid", "integer", "smallint")
                   and kq not in ("[false]", "[null]", "null", ""))
        if ten in CONG_KHAI and CONG_KHAI_KHOA.issuperset(_khoa_data(kq)):
            pass  # hàm công khai theo thiết kế: chỉ được trả đúng các khoá đã duyệt (không thêm khoá nào khác)
        elif DAU in kq or str(HAT_B) in kq or la or any(m in kq for m in ma_b) or mot_bit:
            ro.append("%s(%s) -> %s" % (ten, ", ".join(bo), kq[:300]))
        if r.get("doi"):
            doi.append("%s(%s)" % (ten, ", ".join(bo)))
    ket = sorted(t for t, v in chi_du_lieu_sai.items() if v and t not in DUNG_O_KIEM_DAU_VAO)
    print("%s: %d lần gọi chạy xong, %d lỗi SQL, %d hàm" % (actor, so_chay, len(cau) - so_chay, len(chi_du_lieu_sai)))
    return so_chay, ro, doi, ket


@pytest.mark.parametrize("actor", ACTORS_A)
def test_vai_truong_A_khong_doc_khong_sua_du_lieu_truong_B(du_lieu, ham, actor):  # noqa: F811
    so_chay, ro, doi, ket = _quet(du_lieu, ham, actor)
    assert so_chay > 0
    assert not ket, ("mọi lần gọi đều dừng ở `du_lieu_sai` (bộ quét không chạm tới phần kiểm quyền; sửa _gia_tri): "
                     + ", ".join(ket))
    assert not ro, "%s (trường A) đọc được dữ liệu trường B:\n" % actor + "\n".join(ro[:40])
    assert not doi, "%s (trường A) sửa được dòng của trường B:\n" % actor + "\n".join(doi[:40])


def test_bo_quet_bat_duoc_ro_ri(du_lieu):  # noqa: F811
    """Tự kiểm: một hàm cố ý rò (đọc tên học sinh B bỏ qua quyền) phải bị bắt."""
    rc, out, err = du_lieu.psql("""
        begin;
        create function public.bm2_ro(p_term uuid) returns jsonb language sql security definer set search_path = '' as
          $$ select jsonb_agg(p.full_name) from public.profile p join public.membership m on m.user_id = p.user_id
             join public.term t on t.org_id = m.org_id where t.id = p_term $$;
        grant execute on function public.bm2_ro(uuid) to authenticated;
        select bm2_kiem.goi('%s', '%s', array[$q$select coalesce(jsonb_agg(to_jsonb(t))::text, '[]') from public.bm2_ro('%s'::uuid) as t$q$])::text;
        rollback;""" % (U["a1"], ORG2, ids(2)["term"]), migration=True)
    assert rc == 0, err
    assert DAU in out


def test_bo_quet_bat_duoc_sua_du_lieu_B(du_lieu):  # noqa: F811
    rc, out, err = du_lieu.psql("""
        begin;
        create function public.bm2_sua(p_club uuid) returns void language sql security definer set search_path = '' as
          $$ update public.club set capacity = capacity + 1 where id = p_club $$;
        grant execute on function public.bm2_sua(uuid) to authenticated;
        select bm2_kiem.goi('%s', '%s', array[$q$select public.bm2_sua('%s'::uuid)::text$q$])::text;
        rollback;""" % (U["a1"], ORG2, ids(2)["club"]), migration=True)
    assert rc == 0, err
    assert json.loads(out.splitlines()[-1])[0]["doi"] is True


def test_bo_quet_chay_dung_vai_va_uid(du_lieu):  # noqa: F811
    """Tự kiểm: lời gọi thật sự chạy với vai authenticated + uid của người trường A, và hàm của chính trường A
    trả dữ liệu A (nên việc không thấy dữ liệu B là do kiểm quyền, không phải do lời gọi hỏng)."""
    a = ids(1)
    cau = ["select current_user::text", "select app.uid()::text",
           "select coalesce(jsonb_agg(to_jsonb(t))::text, '[]') from public.danh_sach_xep('%s'::uuid) as t" % a["term"]]
    rc, out, err = du_lieu.psql("select bm2_kiem.goi('%s', '%s', array[%s]::text[])::text;" % (
        U["a1"], ORG2, ", ".join("$q$%s$q$" % c for c in cau)), migration=True)
    assert rc == 0, err
    kq = [r.get("kq") for r in json.loads(out)]
    assert kq[0] == "authenticated" and kq[1] == U["a1"]
    assert "CUAA" in kq[2], kq[2][:300]
