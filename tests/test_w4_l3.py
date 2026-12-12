# -*- coding: utf-8 -*-
"""W4 L3: man hinh lam bai. Kiem: `fast` + server_now cua luu_cau/w4_de_thi, ham bao_co, kiem tra tep MEDIA o may chu
(media_kiem_tra qua luu_cau, doc bang public.media_object tu C4) va policy kho `challenge-media` (storage.objects, chi kieu Supabase).

Dung lai ha tang va fixture cua test_w4_rls.py (mot CSDL tam rieng cho moi tep test). Them: CLB SX (Tuyen chon) co thu thach MEDIA
(CHM) voi mot cau upload; s1 liet ke SX.
"""

import pytest
from test_w2_rls import KIEU, ORG1, U, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_w4_rls import W, _sub, beh, code, js, start, du_lieu_w4  # noqa: F401

QM = "00000000-0000-0000-0000-00000000b4a1"          # cau upload cua CHM
BUCKET = "challenge-media"

FIX = """
insert into public.preference (registration_id, term_id, day_id, club_id, rank) values ('%(r1)s', '%(TO)s', '%(d1)s', '%(SX)s', 4);
insert into public.challenge (id, club_id, kind, title, duration_sec, per_question_sec, pass_mark, opens_at, closes_at)
  values ('%(CHM)s', '%(SX)s', 'MEDIA', 'media', 300, 60, 5, now() - interval '1 hour', now() + interval '1 day');
insert into public.question (id, challenge_id, kind, body) values ('""" + QM + """', '%(CHM)s', 'upload', '{"stem": "Quay video gioi thieu"}');
insert into public.question_key values ('""" + QM + """', '{}');
insert into public.club_staff (club_id, user_id) values ('%(SX)s', '%(c1)s');
"""


@pytest.fixture(scope="module", autouse=True)
def du_lieu_l3(pg, du_lieu_w4):  # noqa: F811
    d = dict(du_lieu_w4)
    d.update(W)
    rc, _, err = pg.psql(FIX % d)
    assert rc == 0, err


# Policy kho Supabase (storage.objects) chi con o kieu Supabase. Tu C4 tep nam tren Vercel Blob; so cai la public.media_object.
CAN_KHO = pytest.mark.skipif(KIEU == "neon", reason="Neon khong co kho tep Supabase; tep nam tren Vercel Blob")

START_M = "select (public.bat_dau_thu_thach('%(CHM)s')->'data'->>'attempt_id') as aid \\gset\n"


def obj(name, size=1_000_000, mime="video/mp4", attempt=":'aid'"):
    """C4: may chu ghi so cai sau khi xem tep tren Vercel Blob (o day: quyen chu so huu)."""
    return ("insert into public.media_object (path, attempt_id, size_bytes, mime) values (%s, %s::uuid, %d, '%s');\n"
            % (name, attempt, size, mime))


NAME = "(:'aid' || '/%s/clip.mp4')" % QM


def luu(resp):
    return "select public.luu_cau(:'aid', '%s', %s::jsonb)::text;\n" % (QM, resp)


def resp(path=None, media="video", dur=12.5, extra=""):
    p = path or "' || :'aid' || '/%s/clip.mp4" % QM
    s = "('{\"path\": \"%s\", \"media\": \"%s\"%s%s}')" % (p, media, (', "duration_s": %s' % dur) if dur is not None else "", extra)
    return s


# ------------------------------------------------------------------ fast + server_now
def test_server_now_trong_de_thi(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + "select abs(extract(epoch from now() - (public.lay_de_thi(:'aid')->'data'->>'server_now')::timestamptz)) < 5;")
    assert rc == 0, err
    assert out[-1] == "t"


def test_tra_loi_nhanh_va_cham_co_fast(pg):  # noqa: F811
    for ago, fast in (("0 seconds", True), ("20 seconds", False)):
        rc, out, err = beh(pg, "s1", start() + """
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset
update public.attempt set per_question_started_at = jsonb_build_object(:'q1', clock_timestamp() - interval '%s') where id = :'aid';
select kind as k from public.question where id = :'q1' \\gset
select public.luu_cau(:'aid', :'q1', case :'k' when 'mcq' then '{"choice": 0}'::jsonb else '{"value": 1}'::jsonb end)::text;
""" % ago)
        r = js(out[-1])
        assert r["ok"] is True and r["data"]["fast"] is fast, (ago, r)
        assert "server_now" in r["data"]


def test_het_gio_cau_khong_bao_fast(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset
update public.attempt set per_question_started_at = jsonb_build_object(:'q1', clock_timestamp() - interval '61 seconds') where id = :'aid';
select public.luu_cau(:'aid', :'q1', 'null')::text;
""")
    r = js(out[-1])
    assert code(r) == "het_gio_cau" and r["data"]["fast"] is False and r["data"]["timed_out"] is True


def test_nguong_tinh_theo_cau_khong_dung_ket_qua_cua_chinh_minh(pg):  # noqa: F811
    # fast_threshold_ms = null -> 10 % trung vi cua cac luot khac (>= 5 mau), con khong thi 3000
    rc, out, err = beh(pg, "s1", "update public.challenge set fast_threshold_ms = null where id = '%(CH1)s'; " + start() + """
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset
select public.nguong_nhanh_ms(:'q1');
""")
    assert rc == 0, err
    assert out[-1] == "3000"                              # chua du 5 mau: nguong tinh 3 giay
    # du 5 luot khac (moi luot dung thoi gian 20 giay tren cau nay): nguong = 10 % trung vi = 2000 ms
    sql = "update public.challenge set fast_threshold_ms = null where id = '%(CH1)s'; " + start() + """
select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset
insert into public.attempt (challenge_id, membership_id, attempt_no, deadline_at, submitted_at)
  select '%(CH1)s', m.id, n.no, now() + interval '1 hour', now() from public.membership m cross join (values (1), (2)) n(no)
  where m.role = 'student' and m.id <> (select membership_id from public.attempt where id = :'aid') limit 5;
insert into public.answer (attempt_id, question_id, response, elapsed_ms)
  select a.id, :'q1', '{}', 20000 from public.attempt a where a.id <> :'aid';
select public.nguong_nhanh_ms(:'q1');
"""
    rc, out, err = beh(pg, "s1", sql)
    assert rc == 0, err
    assert out[-1] == "2000"


# ------------------------------------------------------------------ bao_co
def test_bao_co_tab_hidden_chi_tang(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + """
select public.bao_co(:'aid', 3)->'data'->>'tab_hidden';
select public.bao_co(:'aid', 1)->'data'->>'tab_hidden';
select public.bao_co(:'aid', 7)->'data'->>'tab_hidden';
select flags::text, submitted_at is null from public.attempt where id = :'aid';
""")
    assert rc == 0, err
    assert out[-4:-1] == ["3", "3", "7"]
    assert js(out[-1].split("|")[0]) == {"tab_hidden": 7}


@pytest.mark.parametrize("v", ["-1", "1001", "null"])
def test_bao_co_gia_tri_sai(pg, v):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + "select public.bao_co(:'aid', %s)::text;" % v)
    assert code(js(out[-1])) == "dap_an_khong_hop_le"


def test_bao_co_chu_bai_va_chua_nop(pg):  # noqa: F811
    s = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$; " + start()
         + "do $$ begin perform set_config('request.jwt.claim.sub', '%(s2)s', true); end $$;\nselect public.bao_co(:'aid', 2)::text;\n"
         "do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$;\nselect public.nop_bai(:'aid') is not null;\n"
         "select public.bao_co(:'aid', 2)::text;\nselect public.bao_co(:'aid', 2)::text;")
    rc, out, err = pg.psql("begin; " + _sub(s) + " rollback;")
    lines = out.splitlines()
    assert code(js(lines[-4])) == "khong_du_quyen"
    assert code(js(lines[-2])) == "da_nop"


def test_bao_co_sau_han_nop(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + "update public.attempt set deadline_at = clock_timestamp() - interval '31 seconds' where id = :'aid';\n"
                       "select public.bao_co(:'aid', 2)::text;")
    assert code(js(out[-1])) == "qua_han_nop"


def test_authenticated_goi_duoc_bao_co_nhung_khong_media_kiem_tra(pg):  # noqa: F811
    rc, _, _ = pg.as_actor("anon", _sub("select public.bao_co('%(CH1)s', 1);"))
    assert rc != 0
    rc, _, _ = pg.as_actor("s1", _sub("select public.media_kiem_tra('%(CH1)s', '%(CH1)s', '{}');"))
    assert rc != 0


# ------------------------------------------------------------------ MEDIA qua luu_cau
def test_media_hop_le_duoc_luu_va_chuan_hoa(pg):  # noqa: F811
    sql = START_M + obj(NAME) + luu(resp(extra=', "bay": 1') ) + "select response::text from public.answer where attempt_id = :'aid';\n"
    rc, out, err = beh(pg, "s1", sql)
    assert rc == 0, err
    assert js(out[-2])["ok"] is True
    r = js(out[-1])
    assert set(r) == {"path", "media", "duration_s", "size_bytes"}            # trường lạ ("bay") bị bỏ
    assert r["size_bytes"] == 1000000 and r["duration_s"] == 12.5


def test_media_anh_khong_can_thoi_luong(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", START_M + obj("(:'aid' || '/%s/a.jpg')" % QM, mime="image/jpeg") +
                       luu("('{\"path\": \"' || :'aid' || '/%s/a.jpg\", \"media\": \"photo\"}')" % QM))
    assert js(out[-1])["ok"] is True


@pytest.mark.parametrize("ten,sql_resp,ma", [
    ("khong co tep trong kho", None, "media_khong_hop_le"),
    ("duong dan cua luot khac", "('{\"path\": \"00000000-0000-0000-0000-000000000001/%s/clip.mp4\", \"media\": \"video\", \"duration_s\": 5}')" % QM, "media_khong_hop_le"),
    ("duong dan cau khac", "('{\"path\": \"' || :'aid' || '/00000000-0000-0000-0000-000000000002/clip.mp4\", \"media\": \"video\", \"duration_s\": 5}')", "media_khong_hop_le"),
    ("duong dan co ..", "('{\"path\": \"' || :'aid' || '/%s/../x.mp4\", \"media\": \"video\", \"duration_s\": 5}')" % QM, "media_khong_hop_le"),
    ("loai la", "('{\"path\": \"' || :'aid' || '/%s/clip.mp4\", \"media\": \"audio\", \"duration_s\": 5}')" % QM, "media_khong_hop_le"),
    ("video thieu thoi luong", "('{\"path\": \"' || :'aid' || '/%s/clip.mp4\", \"media\": \"video\"}')" % QM, "media_khong_hop_le"),
    ("video thoi luong 0", "('{\"path\": \"' || :'aid' || '/%s/clip.mp4\", \"media\": \"video\", \"duration_s\": 0}')" % QM, "media_khong_hop_le"),
    ("video dai 30,1 giay", "('{\"path\": \"' || :'aid' || '/%s/clip.mp4\", \"media\": \"video\", \"duration_s\": 30.1}')" % QM, "media_qua_dai"),
    ("khong phai doi tuong", "('\"x\"')", "media_khong_hop_le"),
    ("duong dan khong phai chuoi", "('{\"path\": 5, \"media\": \"video\", \"duration_s\": 5}')", "media_khong_hop_le"),
])
def test_media_sai_bi_tu_choi_va_khong_ghi(pg, ten, sql_resp, ma):  # noqa: F811
    sql = START_M + obj(NAME) + luu(sql_resp or "('{\"path\": \"' || :'aid' || '/%s/khac.mp4\", \"media\": \"video\", \"duration_s\": 5}')" % QM) \
        + "select count(*) from public.answer where attempt_id = :'aid';\n"
    rc, out, err = beh(pg, "s1", sql)
    assert rc == 0, err
    assert code(js(out[-2])) == ma, ten
    assert out[-1] == "0"


def test_media_dung_30_giay_nhan(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", START_M + obj(NAME) + luu(resp(dur=30)))
    assert js(out[-1])["ok"] is True


@pytest.mark.parametrize("size,mime,media_,ma", [
    (31457280, "video/mp4", "video", None),
    (1000, "image/jpeg", "video", "media_khong_hop_le"),          # khai video nhung tep la anh
    (1000, "video/mp4", "photo", "media_khong_hop_le"),           # khai anh nhung tep la video
])
def test_media_dung_luong_va_mime(pg, size, mime, media_, ma):  # noqa: F811
    r = resp(media=media_, dur=5 if media_ == "video" else None)
    rc, out, err = beh(pg, "s1", START_M + obj(NAME, size=size, mime=mime) + luu(r))
    j = js(out[-1])
    assert (code(j) if ma else j["ok"]) == (ma or True)


def test_media_chi_cho_cau_upload_va_khong_nop_cho_quiz(pg):  # noqa: F811
    rc, out, err = beh(pg, "s1", start() + obj("(:'aid' || '/00000000-0000-0000-0000-000000000009/a.mp4')") +
                       "select (public.lay_de_thi(:'aid')->'data'->>'current_question_id') as q1 \\gset\n"
                       "select public.luu_cau(:'aid', :'q1', '{\"path\": \"x\", \"media\": \"video\"}')::text;")
    assert code(js(out[-1])) == "dap_an_khong_hop_le"


@pytest.mark.parametrize("ten,dong", [
    ("qua 30 MiB", obj(NAME, size=31457281)),
    ("rong", obj(NAME, size=0)),
    ("MIME pdf", obj(NAME, mime="application/pdf")),
    ("MIME html", obj(NAME, mime="text/html")),
    ("duong dan cua luot khac", obj("('00000000-0000-0000-0000-000000000001/%s/clip.mp4')" % QM)),
    ("them cap thu muc", obj("(:'aid' || '/%s/clip.mp4/x')" % QM)),
    ("ten qua dai", obj("(:'aid' || '/%s/' || repeat('a', 101))" % QM)),
])
def test_so_cai_tu_choi_tep_sai(pg, ten, dong):  # noqa: F811
    rc, out, err = beh(pg, "s1", START_M + dong)
    assert rc != 0 and "violates check constraint" in err, ten


def test_so_cai_chi_service_role_ghi(pg):  # noqa: F811
    for a in ("s1", "a1", "c1", "anon"):
        rc, out, err = pg.as_actor(a, "select count(*) from public.media_object;")
        assert rc != 0 and "permission denied" in err, a
    rc, out, err = objects_as(pg, "s1", obj(NAME))
    assert rc != 0 and "permission denied" in err
    rc, out, err = pg.psql("begin; " + _sub("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$;\n"
                                            + START_M + "set local role service_role;\n" + obj(NAME)
                                            + "select count(*) from public.media_object;\n") + " rollback;")
    assert rc == 0, err
    assert out.splitlines()[-1] == "1"


@pytest.mark.skipif(KIEU != "neon", reason="chi chay o kieu Neon")
def test_neon_khong_co_kho_thi_tu_choi_moi_tep(pg):  # noqa: F811
    """Chua co dong so cai (chua tai len Vercel Blob) thi nop bai MEDIA bi tu choi (dong cua), khong ghi gi."""
    rc, out, err = beh(pg, "s1", START_M + luu(resp()))
    assert rc == 0, err
    assert code(js(out[-1])) == "media_khong_hop_le"


# ------------------------------------------------------------------ chinh sach kho
def objects_as(pg, actor, body, nguoi_lam="s1"):  # noqa: F811
    """s1 bat dau bai MEDIA (quyen chu so huu), roi chay `body` voi vai Postgres that cua `actor`."""
    s = ("do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;\n" % U[nguoi_lam] + START_M
         + "set local role %s;\n" % ("anon" if actor == "anon" else "authenticated")
         + ("" if actor == "anon" else "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;\n" % U[actor])
         + body)
    return pg.psql("begin; " + _sub(s) + " rollback;")


INS = "insert into storage.objects (bucket_id, name, metadata) values ('%s', %s, '{}');\n"


@CAN_KHO
def test_chi_chu_bai_tai_len_dung_duong_dan(pg):  # noqa: F811
    rc, out, err = objects_as(pg, "s1", INS % (BUCKET, NAME))
    assert rc == 0, err
    # bai cua nguoi khac
    rc, out, err = objects_as(pg, "s2", INS % (BUCKET, NAME))
    assert rc != 0 and "row-level security" in err
    # nguoi khong phai hoc sinh
    for a in ("c1", "a1", "p1", "s3", "s5", "anon"):
        rc, out, err = objects_as(pg, a, INS % (BUCKET, NAME))
        assert rc != 0, a


@pytest.mark.parametrize("ten", [
    "(:'aid' || '/00000000-0000-0000-0000-000000000009/clip.mp4')",   # cau khong thuoc bai
    "('00000000-0000-0000-0000-000000000001/%s/clip.mp4')" % QM,      # luot khac
    "(:'aid' || '/%s/clip.mp4/x')" % QM,                              # them cap thu muc
    "(:'aid' || '/%s/clip..mp4 ')" % QM,                              # ky tu la
    "(:'aid' || '/%s/' || repeat('a', 101))" % QM,                    # ten qua dai
    "('x/' || :'aid' || '/%s/clip.mp4')" % QM,                        # tien to la
])
@CAN_KHO
def test_duong_dan_sai_bi_chan(pg, ten):  # noqa: F811
    rc, out, err = objects_as(pg, "s1", INS % (BUCKET, ten))
    assert rc != 0 and "row-level security" in err


def test_kho_khac_va_bai_quiz_khong_duoc_tai(pg):  # noqa: F811
    pg.psql("insert into storage.buckets (id, name) values ('khac', 'khac') on conflict do nothing;")
    rc, out, err = objects_as(pg, "s1", INS % ("khac", NAME))
    assert rc != 0
    # bai QUIZ (CH1) khong cho tai tep len du dung duong dan
    s = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$;\n" + start() +
         "set local role authenticated;\ndo $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$;\n"
         "insert into storage.objects (bucket_id, name, metadata) values ('challenge-media', :'aid' || '/' || (select question_order[1] from public.attempt where id = :'aid') || '/a.mp4', '{}');\n")
    rc, out, err = pg.psql("begin; " + _sub(s) + " rollback;")
    assert rc != 0


def test_khong_tai_sau_han_hoac_sau_khi_nop(pg):  # noqa: F811
    rc, out, err = objects_as(pg, "s1", "reset role;\nupdate public.attempt set deadline_at = clock_timestamp() - interval '1 second' where id = :'aid';\n"
                              "set local role authenticated;\ndo $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;\n" % U["s1"] + INS % (BUCKET, NAME))
    assert rc != 0
    rc, out, err = objects_as(pg, "s1", "reset role;\nupdate public.attempt set submitted_at = now() where id = :'aid';\n"
                              "set local role authenticated;\ndo $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$;\n" % U["s1"] + INS % (BUCKET, NAME))
    assert rc != 0


def count_objs(pg, actor, extra_setup=""):  # noqa: F811
    s = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$;\n" + START_M +
         "insert into storage.objects (bucket_id, name, metadata) values ('challenge-media', :'aid' || '/" + QM + "/clip.mp4', '{}');\n"
         + extra_setup + "set local role authenticated;\n"
         "do $$ begin perform set_config('request.jwt.claim.sub', '" + U[actor] + "', true); end $$;\n"
         "select count(*) from storage.objects where bucket_id = 'challenge-media';\n")
    rc, out, err = pg.psql("begin; " + _sub(s) + " rollback;")
    assert rc == 0, err
    return int(out.splitlines()[-1])


@CAN_KHO
def test_doc_tep_chu_bai_nguoi_cham_va_admin(pg):  # noqa: F811
    cham = "insert into public.grader_assignment (attempt_id, slot, grader_user_id) values (:'aid', 1, '%(c1)s');\n"
    assert count_objs(pg, "s1") == 1
    assert count_objs(pg, "a1") == 1
    assert count_objs(pg, "c1") == 0                    # staff chua duoc phan cong cham: khong doc duoc
    assert count_objs(pg, "c1", cham) == 1              # duoc phan cong thi doc duoc
    for a in ("s2", "s3", "p1", "a2", "o1", "s5"):
        assert count_objs(pg, a) == 0, a
    assert count_objs(pg, "a2", cham) == 0
    # anon
    rc, out, err = pg.as_actor("anon", "select count(*) from storage.objects;")
    assert rc != 0 or out == "0"


def test_khong_sua_khong_xoa_tep(pg):  # noqa: F811
    for dml in ("update storage.objects set name = name || 'x'", "delete from storage.objects"):
        s = ("do $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$;\n" + START_M +
             "insert into storage.objects (bucket_id, name, metadata) values ('challenge-media', :'aid' || '/" + QM + "/clip.mp4', '{}');\n"
             "set local role authenticated;\ndo $$ begin perform set_config('request.jwt.claim.sub', '%(s1)s', true); end $$;\n"
             "with x as (" + dml + " returning 1) select 'N=' || count(*) from x;\n")
        rc, out, err = pg.psql("begin; " + _sub(s) + " rollback;")
        assert rc != 0 or out.splitlines()[-1] == "N=0", dml


@CAN_KHO
def test_kho_rieng_tu_gioi_han_va_mime(pg):  # noqa: F811
    rc, out, err = pg.psql("select public, file_size_limit, array_to_string(allowed_mime_types, ',') from storage.buckets where id = 'challenge-media';")
    assert rc == 0, err
    p, lim, mimes = out.split("|")
    assert p == "f" and int(lim) == 31457280
    assert "video/mp4" in mimes and "image/jpeg" in mimes and "text/html" not in mimes and "application/pdf" not in mimes


def test_chay_lai_migration_an_toan(pg):  # noqa: F811
    import glob
    import os
    f = [x for x in glob.glob(os.path.join(os.path.dirname(__file__), "..", "web", "supabase", "migrations", "*_w4_l3_*.sql"))][0]
    rc, _, err = pg.psql(open(f, encoding="utf-8").read(), migration=True)
    assert rc == 0, err
