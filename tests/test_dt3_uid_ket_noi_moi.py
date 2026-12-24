# -*- coding: utf-8 -*-
"""DT3: app.uid() đúng ngay ở lượt gọi ĐẦU của một kết nối mới.

Neon thật (pg_session_jwt 0.5.0, đo 2026-12-23): Data API đặt `request.jwt.claims` đúng nhưng `auth.uid()` trả null ở lượt đầu của mỗi
kết nối. Giả lập bằng cách cho auth.uid() luôn trả null.
"""
from test_w2_rls import U, pg  # noqa: F401

HONG = "create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;"
DOC = "select 'U=' || coalesce(app.uid()::text, 'null');"


def _uid(pg, claims, truoc="", vai="authenticated"):  # noqa: F811
    rc, out, err = pg.psql("begin; %s set local role %s; do $x$ begin perform set_config('request.jwt.claims', '%s', true); end $x$; %s rollback;"
                           % (truoc, vai, claims, DOC), migration=True)
    assert rc == 0, err
    return out.splitlines()[-1][2:]


def test_luot_dau_cua_ket_noi_moi(pg):  # noqa: F811
    assert _uid(pg, '{"sub":"%s","role":"authenticated"}' % U["s1"], HONG) == U["s1"]


def test_khong_claims_thi_null_hoac_kieu_cu(pg):  # noqa: F811
    assert _uid(pg, "") == "null"
    rc, out, _ = pg.psql("begin; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $x$; %s rollback;" % (U["s2"], DOC), migration=True)
    assert rc == 0 and out.splitlines()[-1] == "U=" + U["s2"]


def test_sub_khong_hop_le_hay_thieu_thi_null(pg):  # noqa: F811
    for c in ('{"role":"anonymous"}', '{"sub":"","role":"authenticated"}', '{"sub":"abc"}', '{"sub":null}'):
        assert _uid(pg, c, HONG) == "null", c


def test_rls_nhan_dung_nguoi_o_luot_dau(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; %s set local role authenticated; do $x$ begin perform set_config('request.jwt.claims', '{\"sub\":\"%s\"}', true); end $x$; "
                           "select 'N=' || count(*) || ' ' || bool_and(user_id = '%s') from public.membership; rollback;" % (HONG, U["s1"], U["s1"]), migration=True)
    assert rc == 0, err
    assert out.splitlines()[-1] == "N=1 true"


def test_than_ham_khong_nhac_toi_ham_uid_cua_neon(pg):  # noqa: F811
    """Trên Neon thật chỉ nhắc tới nó trong thân hàm là lượt đầu đã hỏng (đo 2026-12-23), nên đây là điều kiện, không phải kiểu viết."""
    rc, out, _ = pg.psql("select 'A=' || (position('auth.' in prosrc) > 0) from pg_proc where oid = 'app.uid()'::regprocedure;", migration=True)
    assert rc == 0 and out == "A=false"
