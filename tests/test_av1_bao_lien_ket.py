# -*- coding: utf-8 -*-
"""AV1 (ASVS 6.3.7): tài khoản có sẵn được thêm cách đăng nhập thì chủ tài khoản được báo một lần."""
from test_w2_rls import pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401

NGUOI = ('insert into neon_auth."user" (name, email, "emailVerified", "createdAt") values '
         "('A', 'av1-cu@t.test', true, now() - interval '9 days'), ('B', 'av1-moi@t.test', true, now()), "
         "('C', 'av1-x@ma.clubmatch.invalid', true, now() - interval '9 days'), "
         "('D', 'av1-chua@t.test', false, now() - interval '9 days'); ")
TK = ('insert into neon_auth.account ("accountId", "providerId", "userId", "createdAt") '
      'select \'x\', \'%s\', id, now() - interval \'%d hours\' from neon_auth."user" where email like \'av1-%%\'; ')
TIN = ("select u.email from public.notification n join neon_auth.\"user\" u on u.id = n.user_id "
       "where n.kind = 'cach_dang_nhap_moi' order by 1; rollback;")


def _goi(toi_da):
    return "set local role service_role; select public.av1_bao_lien_ket(%d)::text; reset role; " % toi_da


def test_chi_bao_tai_khoan_co_san_va_chi_mot_lan(pg):  # noqa: F811
    sql = "begin; " + NGUOI + TK % ("google", 1) + _goi(100) + _goi(100) + TIN
    rc, out, err = pg.psql(sql)
    assert rc == 0, err
    dong = [d for d in out.splitlines() if d.strip()]
    lan1, lan2 = [d for d in dong if d.startswith("[")]
    assert "av1-cu@t.test" in lan1 and '"google"' in lan1 and lan2 == "[]"
    assert [d for d in dong if d.startswith("av1-")] == ["av1-cu@t.test"]


def test_khong_co_cau_hinh_thu_thi_chi_bao_trong_ung_dung(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; " + NGUOI + TK % ("google", 1) + _goi(0) + _goi(100) + TIN)
    assert rc == 0, err
    lan = [d for d in out.splitlines() if d.startswith("[")]
    assert lan[0] == "[]" and "av1-cu@t.test" in lan[1]


def test_lien_ket_cu_hon_hai_ngay_thi_bo_qua(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; " + NGUOI + TK % ("google", 72) + _goi(100) + TIN)
    assert rc == 0, err
    assert [d for d in out.splitlines() if d.strip()][-1] == "[]"


def test_nguoi_dung_thuong_khong_goi_duoc(pg):  # noqa: F811
    for vai in ("authenticated", "anonymous"):
        rc, _, err = pg.psql("begin; set local role %s; select public.av1_bao_lien_ket(1); rollback;" % vai)
        assert rc != 0 and "permission denied" in err, vai
