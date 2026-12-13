# -*- coding: utf-8 -*-
"""W4 L4: cham diem, phan tich cau hoi, huy cau, nhap CSV, doi chieu diem san (migration *_w4_l4_cham_diem.sql).

Dung lai ha tang cua test_w4_rls.py (CSDL tam rieng cho moi tep). Fixture them:
  * CLB AN (Tuyen chon, da duyet) co thu thach QUIZ CHAN (5 cau mcq, moi cau 1 diem, dap an dung la lua chon 0) va 9 luot DA NOP
    (ma tran dung/sai co dinh, id luot tang dan de xep hang xac dinh) -> kiem diem, trang thai, phan tich cau hoi, huy cau.
  * CLB SX co thu thach MEDIA CHM (1 cau upload); nguoi cham c1, g2, g3 (club_staff).
Moi ca chay trong BEGIN ... ROLLBACK.
"""
import json
from decimal import ROUND_HALF_UP, Decimal

import pytest
from test_w2_rls import ORG1, U, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_w4_rls import W, _sub, code, js, du_lieu_w4  # noqa: F401

X = {n: "00000000-0000-0000-0000-00000000e4%02x" % i for i, n in enumerate(["g2", "g3"], 1)}
A = {n: "00000000-0000-0000-0000-00000000e5%02x" % i for i, n in enumerate(["AN", "CHAN"] + ["qa%d" % k for k in range(1, 6)], 1)}
QA = [A["qa%d" % k] for k in range(1, 6)]
QM = "00000000-0000-0000-0000-00000000e6a1"
# hang = hoc sinh an1..an9, cot = Q1..Q5 (1 = tra loi dung)
MATRIX = [
    [0, 1, 1, 0, 0], [0, 1, 1, 0, 1], [0, 1, 1, 0, 0],
    [1, 0, 1, 0, 0], [1, 0, 1, 0, 0], [1, 0, 1, 0, 0],
    [1, 0, 1, 0, 1], [1, 0, 1, 0, 1], [1, 0, 1, 0, 1],
]
def att_id(i):
    return "00000000-0000-0000-0000-00000000e7%02x" % i
def usr_id(i):
    return "00000000-0000-0000-0000-00000000e8%02x" % i

FIX = """
insert into auth.users (id, email) values ('%(g2)s', 'g2@t.test'), ('%(g3)s', 'g3@t.test');
insert into public.profile (user_id, full_name, dob_year) values ('%(g2)s', 'Giao vien g2', 1985), ('%(g3)s', 'Giao vien g3', 1985);
insert into public.membership (org_id, user_id, role, status) values ('%(O1)s', '%(g2)s', 'club_staff', 'active'), ('%(O1)s', '%(g3)s', 'club_staff', 'active');
insert into public.club (id, term_id, day_id, name, type, capacity, approved, setup_answers, created_by) values
  ('%(AN)s', '%(TO)s', '%(d1)s', 'AN', 'SELECTIVE', 5, true, '{}', '%(a1)s');
insert into public.club_staff (club_id, user_id) values
  ('%(SX)s', '%(c1)s'), ('%(SX)s', '%(g2)s'), ('%(SX)s', '%(g3)s'), ('%(AN)s', '%(c1)s');
insert into public.preference (registration_id, term_id, day_id, club_id, rank) values
  ('%(r1)s', '%(TO)s', '%(d1)s', '%(SX)s', 4), ('%(r2)s', '%(TO)s', '%(d1)s', '%(SX)s', 4), ('%(r1)s', '%(TO)s', '%(d1)s', '%(AN)s', 5);
insert into public.challenge (id, club_id, kind, title, duration_sec, per_question_sec, pass_mark, opens_at, closes_at, mix) values
  ('%(CHM)s', '%(SX)s', 'MEDIA', 'media', 300, 60, 5, now() - interval '1 hour', now() + interval '1 day', '{"easy": 1}'),
  ('%(CHAN)s', '%(AN)s', 'QUIZ', 'an', 600, 60, 5, now() - interval '1 hour', now() + interval '1 day', '{"easy": 5}');
insert into public.question (id, challenge_id, kind, body) values ('""" + QM + """', '%(CHM)s', 'upload', '{"stem": "Quay video"}');
insert into public.question_key values ('""" + QM + """', '{}');
"""


def _fixture_an():
    s = []
    for k, q in enumerate(QA, 1):
        s.append("insert into public.question (id, challenge_id, kind, body, difficulty, sort) values ('%s', '%s', 'mcq', "
                 "'{\"stem\": \"Q%d\", \"options\": [\"a\", \"b\", \"c\"]}', 'easy', %d);" % (q, A["CHAN"], k, k))
        s.append("insert into public.question_key values ('%s', '{\"choice\": 0}');" % q)
    for i, row in enumerate(MATRIX, 1):
        s.append("insert into auth.users (id, email) values ('%s', 'an%d@t.test');" % (usr_id(i), i))
        s.append("insert into public.profile (user_id, full_name, dob_year) values ('%s', 'Hoc sinh an%d', 2008);" % (usr_id(i), i))
        s.append("insert into public.membership (org_id, user_id, role, status, student_code) values ('%s', '%s', 'student', 'active', 'N%02d');"
                 % (ORG1, usr_id(i), i))
        s.append("insert into public.registration (term_id, membership_id, status) select '%s', m.id, 'submitted' from public.membership m where m.user_id = '%s' and m.role = 'student';" % (G["TO"], usr_id(i)))
        s.append("insert into public.preference (registration_id, term_id, day_id, club_id, rank) select g.id, '%s', '%s', '%s', 1 from public.registration g join public.membership m on m.id = g.membership_id where m.user_id = '%s';" % (G["TO"], G["d1"], A["AN"], usr_id(i)))
        s.append("insert into public.attempt (id, challenge_id, membership_id, deadline_at, submitted_at, question_order) "
                 "select '%s', '%s', m.id, now() + interval '1 hour', now(), array[%s]::uuid[] from public.membership m where m.user_id = '%s' and m.role = 'student';"
                 % (att_id(i), A["CHAN"], ", ".join("'%s'" % q for q in QA), usr_id(i)))
        for k, ok in enumerate(row):
            s.append("insert into public.answer (attempt_id, question_id, response, elapsed_ms) values ('%s', '%s', '{\"choice\": %d}', 20000);"
                     % (att_id(i), QA[k], 0 if ok else 1))
    s.append("select public.w4_cham_lai_thu_thach('%s');" % A["CHAN"])
    return "\n".join(s)


@pytest.fixture(scope="module", autouse=True)
def du_lieu_l4(pg, du_lieu_w4):  # noqa: F811
    d = dict(du_lieu_w4)
    d.update(W)
    d.update(X)
    d.update(A)
    rc, _, err = pg.psql(FIX % d)
    assert rc == 0, err
    rc, _, err = pg.psql(_fixture_an())
    assert rc == 0, err


def run(pg, actor, body, **kw):  # noqa: F811
    """Chay `body` (quyen chu so huu) voi auth.uid() = actor (ten trong U/X hoac uuid). Tra (rc, dong, loi)."""
    uid = X.get(actor) or U.get(actor) or actor
    pre = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;" % uid
    kw.update(X)
    kw.update(A)
    rc, out, err = pg.psql("begin; %s %s rollback;" % (pre, _sub(body, **kw)))
    return rc, out.splitlines(), err


def as_(who):
    uid = X.get(who) or U[who]
    return "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;\n" % uid


def lam_bai(ch="CH1"):
    return "select (public.bat_dau_thu_thach('%%(%s)s')->'data'->>'attempt_id') as aid \\gset\n" % ch


# Tra loi nhieu cau cua luot :aid (cua CH1): n_dung cau dau dung, con lai sai. Ghi truc tiep (chu so huu) nhu luu_cau da luu.
DAT_TRA_LOI = """
create or replace function pg_temp.resp(q uuid, ok boolean) returns jsonb language sql as $f$
  select case when qq.kind = 'mcq'
           then jsonb_build_object('choice', case when ok then (k.answer_key ->> 'choice')::int
                                                   else mod((k.answer_key ->> 'choice')::int + 1, jsonb_array_length(qq.body -> 'options')) end)
           else jsonb_build_object('value', case when ok then (k.answer_key ->> 'value')::numeric else (k.answer_key ->> 'value')::numeric + 100 end) end
  from public.question qq join public.question_key k on k.question_id = qq.id where qq.id = q $f$;
select set_config('w4.aid', :'aid', true);
do $$
declare qo uuid[]; p int := 0; q uuid;
begin
  select question_order into qo from public.attempt where id = current_setting('w4.aid')::uuid;
  foreach q in array qo loop
    p := p + 1;
    insert into public.answer (attempt_id, question_id, response, elapsed_ms)
    values (current_setting('w4.aid')::uuid, q, pg_temp.resp(q, p <= %d), 20000);
  end loop;
end $$;
"""


def tra_loi(n_dung):
    return DAT_TRA_LOI % n_dung


def so_hang(out, n):
    return out[-n:]


# ------------------------------------------------------------------ cham tu dong khi nop
@pytest.mark.parametrize("n_dung,diem", [(5, 10), (4, 8), (3, 6), (2, 4), (1, 2), (0, 0)])
def test_nop_bai_cham_tu_dong(pg, n_dung, diem):  # noqa: F811
    rc, out, err = run(pg, "s1", lam_bai() + tra_loi(n_dung) +
                       "select public.nop_bai(:'aid')::text;\n"
                       "select final_score || '|' || source from public.score where challenge_id <> '%(CHAN)s';\n"
                       "select count(*) from public.answer where attempt_id = :'aid' and auto_score is not null;")
    assert rc == 0, err
    r = js(out[-3])
    assert r["ok"] is True and set(r["data"]) == {"submitted_at", "fast_ratio", "retake_offered"}     # khong tra diem cho hoc sinh
    assert out[-2] == "%d|auto" % diem
    assert out[-1] == "5"


def test_cau_bo_trong_tinh_khong(pg):  # noqa: F811
    # tra loi dung ca 5 roi bo 2 cau cuoi (nhu chua tra loi): 3 / 5 * 10 = 6
    rc, out, err = run(pg, "s1", lam_bai() + tra_loi(5) +
                       "delete from public.answer where attempt_id = :'aid' and question_id in "
                       "(select q from public.attempt a, unnest(a.question_order[4:5]) q where a.id = :'aid');\n"
                       "select public.nop_bai(:'aid') is not null;\n"
                       "select final_score from public.score where challenge_id <> '%(CHAN)s';")
    assert rc == 0, err
    assert out[-1] == "6"


def test_so_numeric_dung_trong_dung_sai(pg):  # noqa: F811
    # cau numeric 42 +- 0.5 (medium): 42.4 dung, 42.6 sai ; hard num 7 +- 0 : 7 dung, 7.0001 sai
    sql = """
select set_config('w4.aid', :'aid', true);
update public.attempt set question_order = array(select id from public.question where challenge_id = '%(CH1)s' and kind = 'numeric' order by body ->> 'stem')
  where id = :'aid';
insert into public.answer (attempt_id, question_id, response, elapsed_ms)
  select :'aid', q.id, jsonb_build_object('value', case when q.body ->> 'stem' = 'medium num' then MED else HARD end), 20000
    from public.question q where q.challenge_id = '%(CH1)s' and q.kind = 'numeric';
select public.nop_bai(:'aid') is not null;
select string_agg(q.body ->> 'stem' || '=' || an.auto_score, ',' order by q.body ->> 'stem') from public.answer an join public.question q on q.id = an.question_id where an.attempt_id = :'aid';
select final_score from public.score where challenge_id <> '%(CHAN)s';
"""
    for med, hard, esperado, fin in (("42.4", "7", "hard num=1.00,medium num=1.00", "10"), ("42.6", "7.0001", "hard num=0.00,medium num=0.00", "0")):
        rc, out, err = run(pg, "s1", lam_bai() + sql.replace("MED", med).replace("HARD", hard))
        assert rc == 0, err
        assert out[-2] == esperado and out[-1] == fin, (med, out[-3:])


def test_hoc_sinh_khong_doc_score_va_answer(pg):  # noqa: F811
    for actor in ("s1", "s2", "p1", "x1", "o1", "anon"):
        rc, out, _ = pg.as_actor(actor, "select count(*) from public.score;")
        assert rc != 0 or out == "0", actor
    rc, out, _ = pg.as_actor("s1", "select count(*) from public.answer;")
    assert rc != 0 or out == "0"


# ------------------------------------------------------------------ luot lam lai: diem lay tu luot nop moi nhat
def test_lam_lai_luot_hai_thay_luot_mot(pg):  # noqa: F811
    sql = lam_bai() + tra_loi(2) + """
select public.nop_bai(:'aid') is not null;
select final_score from public.score where challenge_id <> '%(CHAN)s';
update public.attempt set retake_offered = true where id = :'aid';
select (public.bat_dau_thu_thach('%(CH1)s')->'data'->>'attempt_id') as aid2 \\gset
select final_score from public.score where challenge_id <> '%(CHAN)s';
"""
    sql2 = ("select set_config('w4.aid', :'aid2', true);\n"
            "do $$ declare qo uuid[]; q uuid; begin select question_order into qo from public.attempt where id = current_setting('w4.aid')::uuid;\n"
            "foreach q in array qo loop insert into public.answer (attempt_id, question_id, response, elapsed_ms) values (current_setting('w4.aid')::uuid, q, pg_temp.resp(q, true), 20000); end loop; end $$;\n"
            "select public.nop_bai(:'aid2') is not null;\nselect final_score from public.score where challenge_id <> '%(CHAN)s';\n"
            "select public.w4_cham_luot(:'aid') is not null;\nselect final_score from public.score where challenge_id <> '%(CHAN)s';")      # cham lai luot 1 KHONG de len luot 2
    rc, out, err = run(pg, "s1", sql + sql2)
    assert rc == 0, err
    assert out[-1] == "10" and out[-3] == "10"
    assert out[-7] == "4" and out[-6] == "4" and out[-4] == "t"   # luot 2 dang lam: van giu diem luot 1


# ------------------------------------------------------------------ chot luot qua han
def test_chot_qua_han_cham_tu_bai_da_luu(pg):  # noqa: F811
    sql = lam_bai() + tra_loi(4) + """
update public.attempt set deadline_at = clock_timestamp() - interval '40 seconds' where id = :'aid';
select public.w4_chot_qua_han();
select (submitted_at is not null)::text || '|' || coalesce(flags ->> 'auto_closed', '') from public.attempt where id = :'aid';
select final_score || '|' || source from public.score where challenge_id <> '%(CHAN)s';
select public.w4_chot_qua_han();
"""
    rc, out, err = run(pg, "s1", sql)
    assert rc == 0, err
    assert out[-4] == "1" and out[-3] == "true|true" and out[-2] == "8|auto" and out[-1] == "0"


def test_chua_den_deadline_cong_30_giay_thi_chua_chot(pg):  # noqa: F811
    rc, out, err = run(pg, "s1", lam_bai() + tra_loi(4) +
                       "update public.attempt set deadline_at = clock_timestamp() - interval '20 seconds' where id = :'aid';\n"
                       "select public.w4_chot_qua_han(); select count(*) from public.score where challenge_id <> '%(CHAN)s';")
    assert rc == 0, err
    assert out[-2] == "0" and out[-1] == "0"


def test_chot_qua_han_ban_quan_ly(pg):  # noqa: F811
    body = lam_bai() + tra_loi(5) + "update public.attempt set deadline_at = clock_timestamp() - interval '1 minute' where id = :'aid';\n"
    rc, out, err = run(pg, "s1", body + as_("c1") + "select public.chot_qua_han('%(CH1)s')::text; select final_score from public.score where challenge_id <> '%(CHAN)s';")
    assert rc == 0, err
    assert js(out[-2])["data"]["da_chot"] == 1 and out[-1] == "10"
    rc, out, err = run(pg, "s1", body + "select public.chot_qua_han('%(CH1)s')::text;")      # hoc sinh khong chot duoc
    assert code(js(out[-1])) == "khong_du_quyen"


def test_media_khong_nop_gi_qua_han_thi_0(pg):  # noqa: F811
    rc, out, err = run(pg, "s1", lam_bai("CHM") +
                       "update public.attempt set deadline_at = clock_timestamp() - interval '1 minute' where id = :'aid';\n"
                       "select public.w4_chot_qua_han(); select final_score || '|' || source from public.score where challenge_id <> '%(CHAN)s';")
    assert rc == 0, err
    assert out[-1] == "0|auto"


# ------------------------------------------------------------------ quyen EXECUTE
@pytest.mark.parametrize("fn", ["w4_cham_luot('%(CH1)s')", "w4_chot_qua_han()", "w4_ghi_diem('%(CH1)s', 5, 'auto')", "w4_tinh_media('%(CH1)s')",
                                "w4_cham_lai_thu_thach('%(CH1)s')", "w4_con_cham_duoc('%(CH1)s')", "w4_dong_bo_clb('%(S1)s')"])
@pytest.mark.parametrize("actor", ["s1", "c1", "a1", "anon"])
def test_ham_noi_bo_khong_cho_authenticated(pg, fn, actor):  # noqa: F811
    rc, _, _ = pg.as_actor(actor, _sub("select public.%s;" % fn))
    assert rc != 0


@pytest.mark.parametrize("fn", ["chot_qua_han('%(CH1)s')", "phan_cong_cham('%(CHM)s')", "hang_doi_cham('%(CHM)s')", "cham_bai('%(CH1)s', 5)",
                                "bang_diem_thu_thach('%(CH1)s')", "phan_tich_cau_hoi('%(CH1)s')", "huy_cau_hoi('%(CH1)s')",
                                "nhap_diem_csv('%(TO)s', '[]')"])
def test_anon_khong_goi_ham_l4(pg, fn):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", _sub("select public.%s;" % fn))
    assert rc != 0


# ------------------------------------------------------------------ MEDIA: phan cong, an danh, cham, trung binh
MEDIA_NOP = """
select (public.bat_dau_thu_thach('%(CHM)s')->'data'->>'attempt_id') as {v} \\gset
insert into public.answer (attempt_id, question_id, response, elapsed_ms)
  values (:'{v}', '""" + QM + """', jsonb_build_object('path', :'{v}' || '/""" + QM + """/clip.mp4', 'media', 'video', 'duration_s', 12), 20000);
select public.nop_bai(:'{v}') is not null;
"""


def hai_bai():
    return (as_("s1") + MEDIA_NOP.format(v="a1id") + as_("s2") + MEDIA_NOP.format(v="a2id"))


def test_media_nop_chua_co_diem_va_phan_cong_2_nguoi(pg):  # noqa: F811
    rc, out, err = run(pg, "s1", hai_bai() + "select count(*) from public.score where challenge_id <> '%(CHAN)s';\n" + as_("c1") +
                       "select public.phan_cong_cham('%(CHM)s')::text;\n"
                       "select count(*) || '|' || count(distinct attempt_id) || '|' || count(distinct grader_user_id) from public.grader_assignment;\n"
                       "select (select count(*) from public.grader_assignment g where g.attempt_id = :'a1id' and g.slot in (1, 2)) = 2;\n"
                       "select public.phan_cong_cham('%(CHM)s')::text;")
    assert rc == 0, err
    assert out[-5] == "0"
    assert js(out[-4])["data"]["da_gan"] == 4
    assert out[-3].startswith("4|2|") and int(out[-3].split("|")[2]) >= 2      # 2 bai x 2 nguoi, chia deu trong 3 nguoi
    assert out[-2] == "t"
    assert js(out[-1])["data"]["da_gan"] == 0                       # lan hai khong gan them


def test_phan_cong_thieu_nguoi_cham_va_quyen(pg):  # noqa: F811
    rc, out, err = run(pg, "s1", hai_bai() + as_("c1") +
                       "delete from public.club_staff where club_id = '%(SX)s' and user_id in ('%(g2)s', '%(g3)s');\n"
                       "select public.phan_cong_cham('%(CHM)s')::text;")
    r = js(out[-1])
    assert code(r) == "thieu_nguoi_cham" and r["errors"][0]["params"] == {"co": 1, "can": 2}
    for actor in ("s1", "s2", "p1", "g2"):
        rc, out, err = run(pg, actor, "select public.phan_cong_cham('%(CHM)s')::text;") if actor != "g2" else (0, ["x"], "")
        if actor != "g2":
            assert code(js(out[-1])) == "khong_du_quyen", actor
    rc, out, err = run(pg, "c1", "select public.phan_cong_cham('%(CH1)s')::text;")
    assert code(js(out[-1])) == "khong_phai_media"


GAN_G2_G3 = ("delete from public.grader_assignment;\n"
             "insert into public.grader_assignment (attempt_id, slot, grader_user_id) select id, 1, '%(g2)s' from public.attempt where challenge_id = '%(CHM)s';\n"
             "insert into public.grader_assignment (attempt_id, slot, grader_user_id) select id, 2, '%(g3)s' from public.attempt where challenge_id = '%(CHM)s';\n")


def cham(att, g2, g3):
    return (as_("g2") + "select public.cham_bai(:'%s', %d)::text;\n" % (att, g2) + as_("g3") + "select public.cham_bai(:'%s', %d)::text;\n" % (att, g3))


def test_hang_doi_an_danh_va_trung_binh_lam_tron(pg):  # noqa: F811
    sql = (hai_bai() + as_("c1") + "select public.phan_cong_cham('%(CHM)s');\nselect set_config('w4.gx', '', true);\n" +
           GAN_G2_G3
           + as_("g2") + "select public.hang_doi_cham('%(CHM)s')::text;\n"
           + cham("a1id", 7, 8) +
           "select final_score || '|' || source from public.score where challenge_id <> '%(CHAN)s';\n"
           "select public.cham_bai(:'a1id', 7)::text;\n")
    rc, out, err = run(pg, "s1", sql)
    assert rc == 0, err
    q = js([l for l in out if l.startswith('{"ok": true, "data": [')][0])
    txt = json.dumps(q)
    assert len(q["data"]) == 2
    for it in q["data"]:
        assert set(it) == {"attempt_id", "ma", "slot", "my_score", "media"}
        assert it["media"] and set(it["media"][0]) == {"question_id", "stem", "path", "media", "duration_s"}
    for banned in ("S001", "S002", "Hoc sinh", "u01", "membership", "student", "full_name", "class"):
        assert banned not in txt, banned
    assert [it["ma"] for it in q["data"]] == ["B001", "B002"]
    assert any(l == "8|manual" for l in out), out[-6:]       # (7 + 8) / 2 = 7,5 -> 8


@pytest.mark.parametrize("a,b,fin", [(7, 8, 8), (6, 6, 6), (3, 6, 5), (0, 1, 1), (9, 10, 10), (4, 5, 5)])
def test_trung_binh_hai_nguoi_cham(pg, a, b, fin):  # noqa: F811
    sql = (hai_bai() + as_("c1") + "select public.phan_cong_cham('%(CHM)s');\n" +
           GAN_G2_G3
           + cham("a1id", a, b) + "select count(*) from public.score where challenge_id <> '%(CHAN)s';\nselect final_score from public.score where challenge_id <> '%(CHAN)s';")
    rc, out, err = run(pg, "s1", sql)
    assert rc == 0, err
    assert out[-1] == str(fin)


def test_mot_nguoi_cham_chua_co_diem_va_khong_cham_lai_bai_nguoi_khac(pg):  # noqa: F811
    sql = (hai_bai() + as_("c1") + "select public.phan_cong_cham('%(CHM)s');\n" +
           GAN_G2_G3
           + as_("g2") + "select public.cham_bai(:'a1id', 7)::text;\nselect count(*) from public.score where challenge_id <> '%(CHAN)s';\n"
           "select public.cham_bai(:'a1id', 11)::text;\nselect public.cham_bai(:'a1id', -1)::text;\n"
           + as_("c1") + "select public.cham_bai(:'a1id', 5)::text;\n"
           + as_("s1") + "select public.cham_bai(:'a1id', 10)::text;\n")
    rc, out, err = run(pg, "s1", sql)
    assert rc == 0, err
    assert js(out[-6])["data"]["da_cham"] == 1 and out[-5] == "0"
    assert code(js(out[-4])) == "diem_khong_hop_le" and code(js(out[-3])) == "diem_khong_hop_le"
    assert code(js(out[-2])) == "khong_du_quyen" and code(js(out[-1])) == "khong_du_quyen"


def test_nguoi_cham_khong_thay_bai_khong_duoc_gan(pg):  # noqa: F811
    sql = (hai_bai() + as_("c1") + "select public.phan_cong_cham('%(CHM)s');\n"
           "delete from public.grader_assignment;\ninsert into public.grader_assignment (attempt_id, slot, grader_user_id) values (:'a1id', 1, '%(g2)s');\n"
           + as_("g2") + "select jsonb_array_length(public.hang_doi_cham('%(CHM)s')->'data');\n"
           "select public.cham_bai(:'a2id', 5)::text;\n"
           + as_("g3") + "select jsonb_array_length(public.hang_doi_cham('%(CHAN)s')->'data');")
    rc, out, err = run(pg, "s1", sql)
    assert rc == 0, err
    assert out[-3] == "1" and code(js(out[-2])) == "khong_du_quyen" and out[-1] == "0"


def test_lech_hai_nguoi_cham_canh_bao(pg):  # noqa: F811
    base = (hai_bai() + as_("c1") + "select public.phan_cong_cham('%(CHM)s');\n" +
            GAN_G2_G3)
    for (p1, p2, q1, q2, canh_bao, tb) in ((7, 8, 3, 6, True, 2.0), (7, 8, 5, 6, False, 1.0), (8, 8, 2, 2, False, 0.0)):
        rc, out, err = run(pg, "s1", base + cham("a1id", p1, p2) + cham("a2id", q1, q2) + as_("c1") +
                           "select public.phan_tich_cau_hoi('%(CHM)s')::text;")
        assert rc == 0, err
        g = js(out[-1])["data"]["grader_gap"]
        assert g["warning"] is canh_bao and float(g["avg_gap"]) == tb and g["n_pairs"] == 2, (p1, p2, q1, q2, g)


# ------------------------------------------------------------------ trang thai + phan tich cau hoi
def test_bang_diem_trang_thai(pg):  # noqa: F811
    rc, out, err = run(pg, "a1", "select public.bang_diem_thu_thach('%(CHAN)s')::text;")
    assert rc == 0, err
    d = js(out[-1])["data"]
    por_codigo = {x["student_code"]: x for x in d}
    assert len(d) == 10                                           # 9 hoc sinh co luot + s1 (S001) co liet ke AN nhung chua lam
    assert por_codigo["S001"]["status"] == "NOT_ATTEMPTED" and por_codigo["S001"]["final_score"] is None
    for i, row in enumerate(MATRIX, 1):
        x = por_codigo["N%02d" % i]
        fin = 2 * sum(row)
        assert x["final_score"] == fin and x["source"] == "auto"
        assert x["status"] == ("BELOW_PASS" if fin < 5 else "GRADED"), x
        assert x["full_name"] == "Hoc sinh an%d" % i


def test_bang_diem_chi_nguoi_quan_ly(pg):  # noqa: F811
    for actor in ("s1", "p1", "o1", "x1"):
        rc, out, err = run(pg, actor, "select public.bang_diem_thu_thach('%(CHAN)s')::text;")
        assert code(js(out[-1])) == "khong_du_quyen", actor
    rc, out, err = run(pg, "c1", "select public.bang_diem_thu_thach('%(CHAN)s')::text;")
    assert js(out[-1])["ok"] is True
    rc, out, err = run(pg, "c1", "select public.bang_diem_thu_thach('%(CH1)s')::text;")      # c1 la staff cua S1 (co CH1)
    assert js(out[-1])["ok"] is True
    rc, out, err = run(pg, "a2", "select public.bang_diem_thu_thach('%(CHAN)s')::text;")
    assert code(js(out[-1])) == "khong_du_quyen"


def mong_doi_phan_tich(matrix, bo=()):
    """Cai dat DOC LAP theo FA 7.5: % dung, do phan biet (1/3 cao - 1/3 thap, xep theo diem giam dan roi id tang), co."""
    n = len(matrix)
    cols = [k for k in range(5) if k not in bo]
    tot = [sum(row[k] for k in cols) for row in matrix]
    thu_tu = sorted(range(n), key=lambda i: (-tot[i], att_id(i + 1)))
    t = n // 3
    top, bot = thu_tu[:t], thu_tu[n - t:]
    kq = {}
    for k in range(5):
        pct = sum(r[k] for r in matrix) / n
        disc = sum(matrix[i][k] for i in top) / t - sum(matrix[i][k] for i in bot) / t
        kq[k] = (round(pct, 3), round(disc, 3))
    return kq


def test_phan_tich_cau_hoi_khop_cai_dat_doc_lap(pg):  # noqa: F811
    rc, out, err = run(pg, "a1", "select public.phan_tich_cau_hoi('%(CHAN)s')::text;")
    assert rc == 0, err
    d = js(out[-1])["data"]
    assert d["n_attempts"] == 9
    mong = mong_doi_phan_tich(MATRIX)
    items = {it["stem"]: it for it in d["items"]}
    for k in range(5):
        it = items["Q%d" % (k + 1)]
        assert float(it["pct_correct"]) == mong[k][0] and float(it["discrimination"]) == mong[k][1], (k, it, mong[k])
        assert it["n_seen"] == 9
    assert items["Q1"]["flags"] == ["negative_discrimination"]               # Q1: top 2/3 dung, bottom 3/3 dung
    assert items["Q2"]["flags"] == []
    assert items["Q3"]["flags"] == ["too_easy"]                              # 100 % dung
    assert items["Q4"]["flags"] == ["too_hard"]                              # 0 % dung
    assert "negative_discrimination" not in items["Q5"]["flags"]
    assert float(items["Q5"]["discrimination"]) == 1.0
    assert d["grader_gap"]["n_assigned"] == 0


def test_phan_tich_it_hon_6_bai_khong_co_do_phan_biet(pg):  # noqa: F811
    rc, out, err = run(pg, "a1", "delete from public.attempt where id in ('%s', '%s', '%s', '%s');\nselect public.phan_tich_cau_hoi('%%(CHAN)s')::text;"
                       % tuple(att_id(i) for i in (1, 2, 3, 4)))
    d = js(out[-1])["data"]
    assert d["n_attempts"] == 5 and all(it["discrimination"] is None and it["flags"] in ([], ["too_easy"], ["too_hard"]) for it in d["items"])
    assert all(it["n_seen"] == 5 for it in d["items"])


def test_phan_tich_chi_nguoi_quan_ly(pg):  # noqa: F811
    for actor in ("s1", "p1", "o1"):
        rc, out, err = run(pg, actor, "select public.phan_tich_cau_hoi('%(CHAN)s')::text;")
        assert code(js(out[-1])) == "khong_du_quyen", actor


# ------------------------------------------------------------------ huy cau -> cham lai moi nguoi, nhat ky
def lam_tron(x):
    return int(Decimal(x).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def test_huy_cau_cham_lai_va_nhat_ky(pg):  # noqa: F811
    sql = ("select public.huy_cau_hoi('%s', true, 'Cau sai de')::text;\n"
           "select string_agg(m.student_code || '=' || s.final_score, ',' order by m.student_code) from public.score s join public.membership m on m.id = s.membership_id;\n"
           "select count(*), max(after ->> 'reason'), max((after ->> 'regraded')::int) from public.audit_log where action = 'void_question';\n"
           "select public.phan_tich_cau_hoi('%%(CHAN)s')->'data'->'items' -> 2 ->> 'voided';" % QA[2])
    rc, out, err = run(pg, "a1", sql)
    assert rc == 0, err
    assert js(out[-4]) == {"ok": True, "data": {"da_cham_lai": 9, "khong_doi": False}, "errors": []}
    mong = []
    for i, row in enumerate(MATRIX, 1):
        mong.append("N%02d=%d" % (i, lam_tron(Decimal(10 * (sum(row) - row[2])) / 4)))
    assert out[-3] == ",".join(mong)
    assert out[-2] == "1|Cau sai de|9"
    assert out[-1] == "true"


def test_huy_roi_khoi_phuc_tra_lai_diem_cu(pg):  # noqa: F811
    sql = ("select public.huy_cau_hoi('%s')::text;\nselect public.huy_cau_hoi('%s', false)::text;\n"
           "select string_agg(final_score::text, ',' order by membership_id) from public.score;\n"
           "select public.huy_cau_hoi('%s', false)::text;" % (QA[2], QA[2], QA[2]))
    rc, out, err = run(pg, "a1", sql)
    assert rc == 0, err
    assert sorted(out[-2].split(",")) == sorted(str(2 * sum(r)) for r in MATRIX)
    assert js(out[-1])["data"]["khong_doi"] is True


def test_huy_cau_chi_admin_va_giai_doan(pg):  # noqa: F811
    for actor in ("c1", "s1", "p1", "o1", "a2", "x1"):
        rc, out, err = run(pg, actor, "select public.huy_cau_hoi('%s')::text;" % QA[0])
        assert code(js(out[-1])) == "khong_du_quyen", actor
    for phase in ("ALLOCATED", "SETUP"):
        rc, out, err = run(pg, "a1", "update public.term set phase = '%s' where id = '%%(TO)s'; select public.huy_cau_hoi('%s')::text;" % (phase, QA[0]))
        assert code(js(out[-1])) == "het_giai_doan_cham", phase
    rc, out, err = run(pg, "a1", "select public.huy_cau_hoi('%s')::text;" % QM)                # cau upload khong huy duoc
    assert code(js(out[-1])) == "cau_hoi_khong_hop_le"
    rc, out, err = run(pg, "a1", "select public.huy_cau_hoi(gen_random_uuid())::text;")
    assert code(js(out[-1])) == "khong_tim_thay"


def test_huy_cau_khong_chay_lai_diem_import(pg):  # noqa: F811
    sql = ("update public.score set source = 'import', final_score = 9 where membership_id = (select id from public.membership where student_code = 'N01');\n"
           "select public.huy_cau_hoi('%s')::text;\n"
           "select final_score || '|' || source from public.score where membership_id = (select id from public.membership where student_code = 'N01');" % QA[2])
    rc, out, err = run(pg, "a1", sql)
    assert rc == 0, err
    assert out[-1] == "9|import"


def test_cau_da_huy_khong_duoc_rut_cho_luot_moi(pg):  # noqa: F811
    rc, out, err = run(pg, "a1", "select count(public.huy_cau_hoi(q.id)) from public.question q where q.challenge_id = '%(CH1)s' and q.difficulty = 'hard';\n"
                       + as_("s1") + "select public.bat_dau_thu_thach('%(CH1)s')::text;")
    assert rc == 0, err
    r = js(out[-1])
    assert code(r) == "ngan_hang_thieu" and r["errors"][0]["params"]["do_kho"] == "hard"


# ------------------------------------------------------------------ nhap CSV
def rows(*r):
    return json.dumps([{"line": i + 2, "student_code": a, "club": b, "score": c} for i, (a, b, c) in enumerate(r)])


def csv(pg, actor, data, commit, pre=""):  # noqa: F811
    rc, out, err = run(pg, actor, pre + "select public.nhap_diem_csv('%%(TO)s', '%s', %s)::text;\n"
                       "select count(*) || '|' || coalesce(string_agg(source, ','), '') from public.score where source = 'import';" % (data, commit))
    assert rc == 0, err
    return js(out[-2]), out[-1]


def test_csv_xem_truoc_khong_ghi(pg):  # noqa: F811
    r, dem = csv(pg, "a1", rows(("S001", "AN", "7"), ("N01", "AN", "5")), "false")
    assert r["ok"] and r["data"]["committed"] is False and r["data"]["n_ok"] == 2 and r["data"]["n_error"] == 0
    assert [x["replaces"] for x in r["data"]["rows"]] == [False, True]          # N01 da co diem tu dong
    assert dem == "0|"


def test_csv_loi_tung_dong_va_khong_ghi_gi_khi_co_loi(pg):  # noqa: F811
    du = rows(("S001", "AN", "7"), ("ZZZ", "AN", "5"), ("S001", "Khong co", "5"), ("S002", "AN", "5"), ("S001", "AN", "11"),
              ("S001", "AN", "6.5"), ("S001", "SX", "4"), ("S002", "L1", "5"), ("", "AN", "5"), ("S001", "AN", "8"))
    r, dem = csv(pg, "a1", du, "false")
    ma = [x.get("code") for x in r["data"]["rows"]]
    assert ma[1:6] == ["ma_hoc_sinh_khong_ton_tai", "clb_khong_ton_tai", "khong_liet_ke_clb", "diem_khong_hop_le", "diem_khong_hop_le"]
    assert ma[7:] == ["clb_khong_co_thu_thach", "ma_hoc_sinh_khong_ton_tai", "trung_dong"]
    r2, dem2 = csv(pg, "a1", du, "true")
    assert r2["ok"] is False and code(r2) == "csv_co_loi" and r2["data"]["committed"] is False
    assert dem2 == "0|"                                                      # khong ghi gi ca


def test_csv_ghi_mot_giao_dich_va_nhat_ky(pg):  # noqa: F811
    r, dem = csv(pg, "a1", rows(("S001", "AN", "7"), ("N01", "AN", "5"), (" n02 ", " an ", "0")), "true")
    assert r["ok"] and r["data"]["committed"] is True and r["data"]["n_ok"] == 3
    assert dem == "3|import,import,import"


def test_csv_import_thang_cham_tu_dong_sau_do(pg):  # noqa: F811
    r, _ = csv(pg, "a1", rows(("N01", "AN", "9")), "true",
               pre="")
    rc, out, err = run(pg, "a1", "select public.nhap_diem_csv('%(TO)s', '" + rows(("N01", "AN", "9")) + "', true);\n"
                       "select public.w4_cham_lai_thu_thach('%(CHAN)s');\n"
                       "select final_score || '|' || source from public.score where membership_id = (select id from public.membership where student_code = 'N01');\n"
                       "select count(*) from public.audit_log where action = 'import_scores';")
    assert rc == 0, err
    assert out[-2] == "9|import" and out[-1] == "1"


def test_csv_quyen_va_giai_doan(pg):  # noqa: F811
    for actor in ("s1", "p1", "o1", "x1", "a2"):
        rc, out, err = run(pg, actor, "select public.nhap_diem_csv('%%(TO)s', '%s', false)::text;" % rows(("S001", "AN", "5")))
        assert code(js(out[-1])) == "khong_du_quyen", actor
    r, _ = csv(pg, "c1", rows(("S001", "AN", "5")), "false")                   # c1 la staff cua AN
    assert r["ok"] and r["data"]["n_ok"] == 1
    r, _ = csv(pg, "c1", rows(("S001", "SX", "5")), "false")
    assert r["ok"] and r["data"]["n_ok"] == 0 and r["data"]["rows"][0]["code"] == "khong_du_quyen"      # SX la MEDIA: chi admin nhap diem
    rc, out, err = run(pg, "a1", "update public.term set phase = 'ALLOCATED' where id = '%%(TO)s'; select public.nhap_diem_csv('%%(TO)s', '%s', true)::text;" % rows(("S001", "AN", "5")))
    assert code(js(out[-1])) == "het_giai_doan_cham"
    for bad in ("[]", "{}", "null"):
        rc, out, err = run(pg, "a1", "select public.nhap_diem_csv('%%(TO)s', '%s', false)::text;" % bad)
        assert code(js(out[-1])) == "csv_khong_hop_le", bad


def test_csv_staff_chi_clb_cua_minh(pg):  # noqa: F811
    # g2 la staff O1 nhung KHONG duoc gan AN: moi dong AN bi tu choi
    rc, out, err = run(pg, "g2", "select public.nhap_diem_csv('%%(TO)s', '%s', false)::text;" % rows(("S001", "AN", "5")))
    r = js(out[-1])
    assert r["data"]["n_ok"] == 0 and r["data"]["rows"][0]["code"] == "khong_du_quyen"
    rc, out, err = run(pg, "c1", "select public.nhap_diem_csv('%%(TO)s', '%s', false)::text;" % rows(("S001", "SX", "5"), ("S001", "AN", "5")))
    assert js(out[-1])["data"]["n_ok"] == 1                                    # dong SX (MEDIA) bi tu choi, dong AN (QUIZ) hop le


# ------------------------------------------------------------------ pass_mark <-> setup_answers.diem_san
def test_pass_mark_dong_bo_diem_san_cua_clb(pg):  # noqa: F811
    rc, out, err = run(pg, "a1", "update public.challenge set pass_mark = 7 where id = '%(CHAN)s';\n"
                       "select setup_answers::text from public.club where id = '%(AN)s';")
    assert rc == 0, err
    sa = js(out[-1])
    assert sa["diem_san"] == 7 and sa["loai_thu_thach"] == "TRAC_NGHIEM"


def test_insert_thu_thach_dong_bo_va_giu_loai_media(pg):  # noqa: F811
    rc, out, err = run(pg, "a1", "update public.club set setup_answers = '{\"loai_thu_thach\": \"ANH\", \"diem_san\": 2}' where id = '%(SX)s';\n"
                       "update public.challenge set pass_mark = 6 where id = '%(CHM)s';\nselect setup_answers::text from public.club where id = '%(SX)s';")
    sa = js(out[-1])
    assert sa["diem_san"] == 6 and sa["loai_thu_thach"] == "ANH"


def test_sua_tay_diem_san_clb_bi_ep_ve_pass_mark(pg):  # noqa: F811
    rc, out, err = run(pg, "a1", "update public.club set setup_answers = setup_answers || '{\"diem_san\": 1}' where id = '%(AN)s';\n"
                       "select setup_answers ->> 'diem_san' from public.club where id = '%(AN)s';")
    assert out[-1] == "5"
    rc, out, err = run(pg, "a1", "update public.club set setup_answers = setup_answers || '{\"diem_san\": 1}' where id = '%(L1)s';\n"
                       "select setup_answers ->> 'diem_san' from public.club where id = '%(L1)s';")
    assert out[-1] == "1"                                                     # CLB khong co thu thach: khong bi ep


def test_cong_precheck_open_chap_nhan_thu_thach_dong_bo(pg):  # noqa: F811
    """CLB Tuyen chon chi co challenge (setup_answers rong luc dau): sau dong bo, dieu kien W3 `tuyen_chon_thieu_thu_thach` khong con."""
    sql = ("update public.term set phase = 'PRECHECK' where id = '%(TO)s';\n"
           "update public.club set approved = true, setup_answers = '{}' where id = '%(SX)s';\n"
           "update public.challenge set pass_mark = 4 where id = '%(CHM)s';\n"
           "select setup_answers::text from public.club where id = '%(SX)s';")
    rc, out, err = run(pg, "a1", sql)
    sa = js(out[-1])
    assert sa["diem_san"] == 4 and sa["loai_thu_thach"] in ("VIDEO", "ANH")


# ------------------------------------------------------------------ FIX 1: cham MEDIA an danh (nguoi cham khong ghep duoc clip voi ten)
U.update(X)          # pg.as_actor("g2", ...) dung U


def vai(actor, body):
    """Chay `body` bang quyen chu so huu roi doi sang role `authenticated` voi uid = actor (RLS that), trong giao dich bi huy."""
    pre = "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; set local role authenticated;" % U[actor]
    return pre + "\n" + body


def hai_bai_da_gan():
    return (as_("s1") + MEDIA_NOP.format(v="a1id") + as_("s2") + MEDIA_NOP.format(v="a2id") + GAN_G2_G3.replace(
        "delete from public.grader_assignment;\n", "delete from public.grader_assignment;\n"))


def chay_vai(pg, actor, truoc, sau):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s %s rollback;" % (truoc and _sub(truoc, **X, **A), vai(actor, _sub(sau, **X, **A)), ""))
    return rc, out.splitlines(), err


@pytest.mark.parametrize("actor", ["g2", "g3", "c1"])
def test_nguoi_cham_khong_doc_danh_tinh_khi_chua_cham_xong(pg, actor):  # noqa: F811
    truoc = hai_bai_da_gan()
    sau = ("select count(*) from public.attempt where challenge_id = '%(CHM)s';\n"
           "select count(*) from public.answer where question_id = '" + QM + "';\n"
           "select count(*) from public.score where challenge_id = '%(CHM)s';\n"
           "select (public.bang_diem_thu_thach('%(CHM)s')->'data')::text;\n")
    rc, out, err = chay_vai(pg, actor, truoc, sau)
    assert rc == 0, err
    assert out[-4:-1] == ["0", "0", "0"], out
    d = js(out[-1])
    assert len(d) >= 2
    for x in d:
        assert x["membership_id"] is None and x["student_code"] is None and x["full_name"] == "" and x["class_name"] is None
    txt = out[-1]
    for banned in ("S001", "S002", "u01", "u02", U["s1"], U["s2"]):
        assert banned not in txt, banned


def test_nguoi_cham_van_cham_duoc_qua_hang_doi(pg):  # noqa: F811
    sau = "select jsonb_array_length(public.hang_doi_cham('%(CHM)s')->'data');\nselect public.cham_bai(:'a1id', 7)::text;"
    rc, out, err = pg.psql("begin; %s %s rollback;" % (_sub(hai_bai_da_gan() + as_("c1") + "select public.phan_cong_cham('%(CHM)s');\n" + GAN_G2_G3, **X, **A),
                                                       vai("g2", _sub(sau, **X, **A))))
    assert rc == 0, err
    o = out.splitlines()
    assert o[-2] == "2" and js(o[-1])["ok"] is True


def test_admin_doc_tat_ca_ngay_tu_dau_va_staff_doc_sau_khi_cham_xong(pg):  # noqa: F811
    truoc = hai_bai_da_gan() + "".join("update public.grader_assignment set score = %d where attempt_id = :'%s' and slot = %d;\n" % (v, a, sl)
                                       for a, v1, v2 in (("a1id", 7, 8), ("a2id", 5, 6)) for sl, v in ((1, v1), (2, v2)))
    # chua cham gi: admin thay het
    sau = ("select count(*) from public.attempt where challenge_id = '%(CHM)s';\n"
           "select (public.bang_diem_thu_thach('%(CHM)s')->'data'->0->>'student_code');\n")
    rc, out, err = chay_vai(pg, "a1", hai_bai_da_gan(), sau)
    assert rc == 0, err
    assert out[-2] == "2" and out[-1] in ("S001", "S002")
    # da du hai diem moi bai (trigger tinh final): staff doc duoc
    rc, out, err = chay_vai(pg, "g2", truoc, sau.replace("'%(CHM)s';\n\"", ""))
    assert rc == 0, err
    assert out[-2] == "2" and out[-1] in ("S001", "S002")


def test_quiz_giao_vien_van_doc_nhu_cu(pg):  # noqa: F811
    rc, out, err = chay_vai(pg, "c1", "", "select count(*) from public.attempt where challenge_id = '%(CHAN)s';\nselect count(*) from public.score where challenge_id = '%(CHAN)s';")
    assert rc == 0, err
    assert out[-2:] == ["9", "9"]


def test_hoc_sinh_van_doc_luot_cua_minh_media(pg):  # noqa: F811
    rc, out, err = chay_vai(pg, "s1", hai_bai_da_gan(), "select count(*) from public.attempt where challenge_id = '%(CHM)s';")
    assert rc == 0, err
    assert out[-1] == "1"


# ------------------------------------------------------------------ FIX 2: chot luot bo do khi xuat So nhap
DO_DANG = (lam_bai() + tra_loi(4) + "update public.attempt set deadline_at = clock_timestamp() - interval '1 minute' where id = :'aid';\n")


def test_chot_hoc_ky_cham_luot_bo_do_cua_admin(pg):  # noqa: F811
    rc, out, err = run(pg, "s1", DO_DANG + as_("a1") +
                       "select public.chot_qua_han_hoc_ky('%(TO)s')::text;\n"
                       "select final_score || '|' || source from public.score where challenge_id = '%(CH1)s';")
    assert rc == 0, err
    assert js(out[-2])["data"]["da_chot"] == 1 and out[-1] == "8|auto"


def test_chot_hoc_ky_quyen_va_giai_doan(pg):  # noqa: F811
    for actor in ("c1", "s1", "p1", "a2", "o1"):
        rc, out, err = run(pg, actor, "select public.chot_qua_han_hoc_ky('%(TO)s')::text;")
        assert code(js(out[-1])) == "khong_du_quyen", actor
    rc, out, err = run(pg, "s1", DO_DANG + as_("a1") + "update public.term set phase = 'ALLOCATED' where id = '%(TO)s';\n"
                       "select public.chot_qua_han_hoc_ky('%(TO)s')::text;\nselect count(*) from public.score where challenge_id = '%(CH1)s';")
    assert js(out[-2])["data"]["da_chot"] == 0 and out[-1] == "0"                 # da xep: diem khong doi nua
    rc, out, err = run(pg, "s1", DO_DANG + as_("c1") + "update public.term set phase = 'ALLOCATED' where id = '%(TO)s';\n"
                       "select public.chot_qua_han('%(CH1)s')::text;\nselect count(*) from public.score where challenge_id = '%(CH1)s';")
    assert js(out[-2])["data"]["da_chot"] == 0 and out[-1] == "0"


# ------------------------------------------------------------------ FIX 3: nhap CSV tren MEDIA chi cho admin; khong mo khoa danh tinh som
def test_csv_media_nguoi_cham_bi_tu_choi_khong_ghi_va_van_an_danh(pg):  # noqa: F811
    truoc = hai_bai_da_gan() + GAN_G2_G3.replace("delete from public.grader_assignment;\n", "delete from public.grader_assignment;\n")
    sau = ("select public.nhap_diem_csv('%(TO)s', '" + rows(("S001", "SX", "7"), ("S002", "SX", "6"), ("ZZZ", "SX", "6")) + "', true)::text;\n"
           "select count(*) from public.score where source = 'import' and challenge_id = '%(CHM)s';\n"
           "select count(*) from public.attempt where challenge_id = '%(CHM)s';\n"
           "select (public.bang_diem_thu_thach('%(CHM)s')->'data'->0->>'student_code') is null;")
    for actor in ("g2", "c1"):
        rc, out, err = chay_vai(pg, actor, truoc, sau)
        assert rc == 0, err
        r = js(out[-4])
        assert r["ok"] is False and code(r) == "csv_co_loi"
        assert [x["code"] for x in r["data"]["rows"]] == ["khong_du_quyen"] * 3          # khong lo ma hoc sinh nao co that
        assert out[-3] == "0" and out[-2] == "0" and out[-1] == "t"


def test_csv_media_xem_truoc_khong_lo_ma_hoc_sinh(pg):  # noqa: F811
    sau = "select public.nhap_diem_csv('%(TO)s', '" + rows(("S001", "SX", "7"), ("KHONGCO", "SX", "7")) + "', false)::text;"
    rc, out, err = chay_vai(pg, "g2", hai_bai_da_gan(), sau)
    assert [x["code"] for x in js(out[-1])["data"]["rows"]] == ["khong_du_quyen", "khong_du_quyen"]


def test_csv_media_admin_nhap_duoc(pg):  # noqa: F811
    sau = ("select public.nhap_diem_csv('%(TO)s', '" + rows(("S001", "SX", "7"), ("S002", "SX", "6")) + "', true)::text;\n"
           "select count(*) from public.score where source = 'import' and challenge_id = '%(CHM)s';")
    rc, out, err = chay_vai(pg, "a1", hai_bai_da_gan(), sau)
    assert rc == 0, err
    assert js(out[-2])["ok"] is True and out[-1] == "2"


def test_diem_import_khong_mo_khoa_danh_tinh_cho_nguoi_cham(pg):  # noqa: F811
    # admin import xong (moi bai deu co diem 'import'), nguoi cham van khong doc duoc attempt cho toi khi hai nguoi cham xong
    truoc = hai_bai_da_gan() + as_("a1") + "select public.nhap_diem_csv('%(TO)s', '" + rows(("S001", "SX", "7"), ("S002", "SX", "6")) + "', true);\n"
    rc, out, err = chay_vai(pg, "g2", truoc, "select count(*) from public.attempt where challenge_id = '%(CHM)s';\nselect count(*) from public.score where challenge_id = '%(CHM)s';")
    assert rc == 0, err
    assert out[-2:] == ["0", "0"]


def test_csv_quiz_giao_vien_khong_doi(pg):  # noqa: F811
    r, _ = csv(pg, "c1", rows(("S001", "AN", "5")), "true")
    assert r["ok"] and r["data"]["n_ok"] == 1 and r["data"]["committed"] is True
