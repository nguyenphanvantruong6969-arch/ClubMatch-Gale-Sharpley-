# -*- coding: utf-8 -*-
"""AV1 (ASVS 7.3.1, 7.3.2): phiên quá tuổi tối đa hoặc bỏ không quá lâu bị xoá ở dịch vụ đăng nhập."""
from test_w2_rls import pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401

CHEN = ('insert into neon_auth.session ("userId", "createdAt", "updatedAt", "userAgent") '
        'select id, now() - interval \'%d days\', now() - interval \'%d days\', \'%s\' '
        'from neon_auth."user" limit 1; ')


def test_xoa_dung_phien_qua_han(pg):  # noqa: F811
    sql = "begin; " + CHEN % (1, 0, "av1-moi") + CHEN % (31, 0, "av1-gia") + CHEN % (10, 8, "av1-bo") + CHEN % (29, 6, "av1-con")
    sql += ("set local role service_role; select public.av1_don_phien(30, 7) >= 2; reset role; "
            "select \"userAgent\" from neon_auth.session where \"userAgent\" like 'av1-%' order by 1; rollback;")
    rc, out, err = pg.psql(sql)
    assert rc == 0, err
    assert [d for d in out.splitlines() if d.strip()][-3:] == ["t", "av1-con", "av1-moi"]


def test_nguoi_dung_thuong_khong_goi_duoc(pg):  # noqa: F811
    for vai in ("authenticated", "anonymous"):
        rc, _, err = pg.psql("begin; set local role %s; select public.av1_don_phien(30, 7); rollback;" % vai)
        assert rc != 0 and "permission denied" in err, vai


def test_tham_so_khong_duong_bi_tu_choi(pg):  # noqa: F811
    for a, b in ((0, 7), (30, 0), (-1, 7)):
        rc, _, err = pg.psql("select public.av1_don_phien(%d, %d);" % (a, b))
        assert rc != 0 and "av1_han_phien" in err
