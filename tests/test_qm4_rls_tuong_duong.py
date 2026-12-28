# -*- coding: utf-8 -*-
"""QM4: policy đọc mới của các bảng lớn cho ĐÚNG các dòng như policy cũ.

Cùng mẫu GL9 và QM2: trong một giao dịch bị huỷ, thêm dữ liệu, đọc dưới policy sau migration, dựng lại policy cũ
(chép từ C1, C4, C6, D6, W4, BS2, LT4), đọc lại, so theo từng vai và từng tình huống. Dữ liệu MÔ PHỎNG (fixture
W2 + W3). Chỉ chạy được khi có Postgres.
"""
import pytest

from test_gl9_rls_tuong_duong import ACTORS, TINH_HUONG, _vai
from test_w2_rls import ORG1, U, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401  (du_lieu_w3: autouse)

# Cột ổn định giữa hai lần đọc (bỏ mã tự sinh và thời điểm now()).
COT = {
    "answer": "attempt_id::text",
    "attempt": "challenge_id::text || membership_id",
    "score": "challenge_id::text || membership_id",
    "attendance_mark": "session_id::text || membership_id",
    "attendance_session": "id::text",
    "allocation_result": "run_id::text || membership_id || day_id",
    "round2_preference": "membership_id::text || club_id",
    "placement_change": "membership_id::text || day_id",
    "seat_offer": "membership_id::text || club_id",
    "appeal": "membership_id::text",
    "audit_log": "coalesce(org_id::text, '-') || action || entity",
}
BANG = list(COT)

_QT = "public.term_admin(term_id)"
_CUA_TOI = "exists (select 1 from public.membership m where m.id = membership_id and m.user_id = app.uid())"
_CUA_TOI_IN = "membership_id in (select m.id from public.membership m where m.user_id = (select app.uid()))"
CU_USING = {
    "answer": "public.attempt_manage(attempt_id)",
    "attempt": "public.my_student_membership(membership_id) "
               "or (public.challenge_manage(challenge_id) and public.w4_danh_tinh_mo(challenge_id))",
    "score": "public.challenge_manage(challenge_id) and public.w4_danh_tinh_mo(challenge_id)",
    "attendance_mark": "%s or public.is_club_staff(club_id) or %s" % (_QT, _CUA_TOI),
    "attendance_session": "%s or public.is_club_staff(club_id) or exists (select 1 from public.attendance_mark k "
                          "join public.membership m on m.id = k.membership_id "
                          "where k.session_id = attendance_session.id and m.user_id = app.uid())" % _QT,
    "allocation_result": "%s or (%s and app.ket_qua_da_cong_bo(run_id))" % (_QT, _CUA_TOI_IN),
    "round2_preference": "%s or %s" % (_QT, _CUA_TOI_IN),
    "placement_change": "%s or %s" % (_QT, _CUA_TOI),
    "seat_offer": "%s or %s" % (_QT, _CUA_TOI),
    "appeal": "%s or %s" % (_QT, _CUA_TOI),
    "audit_log": "(org_id is not null and (public.has_role(org_id, array['school_admin']) or app.pa_mo_khoa(org_id))) "
                 "or (org_id is null and public.is_platform_admin())",
}
CU = " ".join(
    "drop policy %(t)s_select on public.%(t)s; create policy %(t)s_select on public.%(t)s "
    "for select to authenticated using (%(u)s);" % {"t": t, "u": CU_USING[t]} for t in BANG)

_S = "(select id from public.membership where user_id = '%s' and role = 'student')"
_RUN = "00000000-0000-0000-0000-0000000e0001"
_CH_QUIZ = "00000000-0000-0000-0000-0000000e0002"   # CLB L1 (c1 phụ trách), trắc nghiệm: danh tính mở
_CH_MEDIA = "00000000-0000-0000-0000-0000000e0003"  # CLB S1 (không ai phụ trách), video chưa chấm: ẩn danh tính
_BUOI = "00000000-0000-0000-0000-0000000e0004"

# Chèn thẳng (tắt trigger nghiệp vụ): chỉ cần dòng để đọc, giao dịch bị huỷ sau đó.
THEM_DONG = """
set local session_replication_role = replica;
insert into public.allocation_run (id, org_id, term_id, seed, input_hash, result_hash, chosen_at)
  values ('{run}', '{org}', '{term}', 1, repeat('a', 64), repeat('b', 64), now());
insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, lines)
  select '{run}', '{term}', m, '{day}', '{clb}', 1, '[]' from unnest(array[{s1}, {s2}]) m;
insert into public.challenge (id, club_id, kind, duration_sec, opens_at, closes_at) values
  ('{quiz}', '{clb}', 'QUIZ', 600, now() - interval '2 day', now() + interval '1 day'),
  ('{media}', '{clb2}', 'MEDIA', 600, now() - interval '2 day', now() + interval '1 day');
insert into public.attempt (id, challenge_id, membership_id, deadline_at, submitted_at)
  select md5(c::text || m::text)::uuid, c, m, now(), now()
  from unnest(array['{quiz}'::uuid, '{media}'::uuid]) c, unnest(array[{s1}, {s2}]) m;
insert into public.answer (attempt_id, question_id) select id, gen_random_uuid() from public.attempt;
insert into public.score (challenge_id, membership_id, final_score, source)
  select challenge_id, membership_id, 7, 'import' from public.attempt;
insert into public.attendance_session (id, term_id, club_id, ngay) values ('{buoi}', '{term}', '{clb}', current_date);
insert into public.attendance_mark (session_id, term_id, club_id, membership_id, trang_thai)
  values ('{buoi}', '{term}', '{clb}', {s1}, 'co_mat');
insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank, pham_vi)
  select '{term}', '{org}', m, '{day}', '{clb}', 1, 'chua_co_cho' from unnest(array[{s1}, {s2}]) m;
insert into public.placement_change (term_id, membership_id, day_id, ly_do)
  select '{term}', m, '{day}', 'admin_doi' from unnest(array[{s1}, {s2}]) m;
insert into public.seat_offer (term_id, org_id, club_id, day_id, membership_id, het_luc)
  select '{term}', '{org}', '{clb}', '{day}', m, now() from unnest(array[{s1}, {s2}]) m;
insert into public.appeal (term_id, org_id, membership_id, loai, noi_dung)
  select '{term}', '{org}', m, 'khac', 'noi dung mo phong' from unnest(array[{s1}, {s2}]) m;
insert into public.audit_log (org_id, action, entity) values ('{org}', 'x', 'y'), (null, 'x', 'y');
set local session_replication_role = origin;
update public.term set phase = 'PUBLISHED' where id = '{term}';
""".format(run=_RUN, quiz=_CH_QUIZ, media=_CH_MEDIA, buoi=_BUOI, org=ORG1, term=G["TO"], day=G["d1"], clb=G["L1"],
           clb2=G["S1"], s1=_S % U["s1"], s2=_S % U["s2"])

THEM = {
    "chua_cong_bo": "update public.term set phase = 'OPEN';",
    "cham_xong_media": "",   # điểm 'import' không tính là đã chấm; đổi sang 'manual' thì lộ danh tính
    "thanh_vien_bi_an": "update public.membership set an_luc = now() where user_id = '%s';" % U["s1"],
    "thoi_phu_trach": "delete from public.club_staff where user_id = '%s';" % U["c1"],
}
THEM["cham_xong_media"] = "update public.score set source = 'manual' where challenge_id = '%s';" % _CH_MEDIA
TAT_CA = dict(TINH_HUONG, **THEM)


def _doc_bang(t):
    k = COT[t]
    return "select '%s|' || coalesce(string_agg(%s, ',' order by %s), '') from public.%s x;" % (t, k, k, t)


def _doc(pg, them, actor, cu=False):  # noqa: F811
    """Kết quả từng bảng cho một vai, trong một giao dịch bị huỷ."""
    sql = "begin; %s %s %s %s %s rollback;" % (THEM_DONG, them, CU if cu else "", _vai(actor),
                                              " ".join(_doc_bang(t) for t in BANG))
    rc, out, err = pg.psql(sql)
    assert rc == 0, "%s: %s" % (actor, err)
    return dict(dong.split("|", 1) for dong in out.splitlines() if "|" in dong)


@pytest.mark.parametrize("tinh_huong", list(TAT_CA))
def test_policy_moi_cho_dung_cac_dong_nhu_cu(pg, tinh_huong):  # noqa: F811
    for actor in ACTORS:
        if actor == "anon":
            continue
        moi = _doc(pg, TAT_CA[tinh_huong], actor)
        cu = _doc(pg, TAT_CA[tinh_huong], actor, cu=True)
        assert moi == cu, "%s / %s: khac o %s" % (tinh_huong, actor, [t for t in BANG if moi[t] != cu[t]])


def test_khach_khong_doc_duoc(pg):  # noqa: F811
    for t in BANG:
        rc, out, err = pg.psql("begin; %s rollback;" % (_vai("anon") + _doc_bang(t)))
        assert rc != 0 and "permission denied" in err or out.endswith("|"), t


def test_bo_so_co_du_lieu_va_bat_duoc_sai_khac(pg):  # noqa: F811
    """Chống đỗ rỗng: mỗi bảng có vai đọc được, người ngoài không đọc được, policy nới quyền thì bộ so thấy khác."""
    thay = {a: _doc(pg, "", a) for a in ("a1", "s1", "c1", "o1", "z1")}
    for t in BANG:
        assert thay["a1"][t] != "", t
        assert thay["o1"][t] == "", t
    assert thay["s1"]["allocation_result"] != "" and thay["s1"]["attendance_session"] != ""
    assert thay["c1"]["attempt"] != "" and thay["c1"]["attendance_mark"] != ""
    ho = "drop policy score_select on public.score; create policy score_select on public.score for select to authenticated using (true);"
    assert _doc(pg, ho, "o1")["score"] != ""
