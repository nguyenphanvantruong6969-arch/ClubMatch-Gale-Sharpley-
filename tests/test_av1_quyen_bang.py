"""AV1: vai người dùng không giữ quyền nào mà RLS không chặn được (TRUNCATE, REFERENCES, TRIGGER) trên bảng public."""

from test_w2_rls import pg  # noqa: F401


def test_khong_bang_nao_cho_nguoi_dung_quyen_ngoai_rls(pg):  # noqa: F811
    rc, out, err = pg.psql(
        "select string_agg(c.relname || ':' || v.vai || ':' || q.quyen, ' ' order by 1) from pg_class c "
        "join pg_namespace n on n.oid = c.relnamespace "
        "cross join (values ('anonymous'), ('authenticated')) v(vai) "
        "cross join (values ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) q(quyen) "
        "where n.nspname = 'public' and c.relkind in ('r', 'p') and has_table_privilege(v.vai, c.oid, q.quyen);")
    assert rc == 0, err
    assert out == "", out
