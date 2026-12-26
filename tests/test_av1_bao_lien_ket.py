# -*- coding: utf-8 -*-
"""AV1 (ASVS 6.3.7): tài khoản có sẵn được thêm cách đăng nhập thì chủ tài khoản được báo một lần."""
import os

from test_w2_rls import NEON, pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401

TEP = os.path.join(NEON, "migrations", "20261229110000_av1_bao_lien_ket.sql")
MOC = "v_moc timestamptz := now();"


def _tep(lui=True):
    """Nội dung migration; `lui` đặt mốc về 30 ngày trước, như đã chạy từ lâu."""
    with open(TEP, encoding="utf-8") as f:
        tep = f.read()
    assert MOC in tep
    return (tep.replace(MOC, "v_moc timestamptz := now() - interval '30 days';") if lui else tep) + "\n"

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
    sql = "begin; " + _tep() + NGUOI + TK % ("google", 1) + _goi(100) + _goi(100) + TIN
    rc, out, err = pg.psql(sql)
    assert rc == 0, err
    dong = [d for d in out.splitlines() if d.strip()]
    lan1, lan2 = [d for d in dong if d.startswith("[")]
    assert "av1-cu@t.test" in lan1 and '"google"' in lan1 and lan2 == "[]"
    assert [d for d in dong if d.startswith("av1-")] == ["av1-cu@t.test"]


def test_khong_co_cau_hinh_thu_thi_chi_bao_trong_ung_dung(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; " + _tep() + NGUOI + TK % ("google", 1) + _goi(0) + _goi(100) + TIN)
    assert rc == 0, err
    lan = [d for d in out.splitlines() if d.startswith("[")]
    assert lan[0] == "[]" and "av1-cu@t.test" in lan[1]


def test_lien_ket_cu_hon_hai_ngay_thi_bo_qua(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; " + _tep() + NGUOI + TK % ("google", 72) + _goi(100) + TIN)
    assert rc == 0, err
    assert [d for d in out.splitlines() if d.strip()][-1] == "[]"


def test_nguoi_dung_thuong_khong_goi_duoc(pg):  # noqa: F811
    for vai in ("authenticated", "anonymous"):
        rc, _, err = pg.psql("begin; set local role %s; select public.av1_bao_lien_ket(1); rollback;" % vai)
        assert rc != 0 and "permission denied" in err, vai


def test_lan_chay_dau_khong_bao_cach_dang_nhap_da_co(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; " + NGUOI + TK % ("google", 1) + _tep(lui=False) + _goi(100) + TIN)
    assert rc == 0, err
    assert [d for d in out.splitlines() if d.strip()][-1] == "[]"


def test_thu_hong_duoc_gui_lai_dung_mot_lan(pg):  # noqa: F811
    tra = ("set local role service_role; select public.tra_lai_thu(array(select id from public.notification "
           "where kind = 'cach_dang_nhap_moi')) >= 0; reset role; ")
    dem = "select 'so=' || count(*) from public.notification where kind = 'cach_dang_nhap_moi'; rollback;"
    rc, out, err = pg.psql("begin; " + _tep() + NGUOI + TK % ("google", 1) + _goi(100) + tra + _goi(100) + _goi(100) + dem)
    assert rc == 0, err
    lan = [d for d in out.splitlines() if d.startswith("[")]
    assert "av1-cu@t.test" in lan[0] and "av1-cu@t.test" in lan[1] and lan[2] == "[]"
    assert "so=1" in out


def test_thu_khong_mang_ten_do_nguoi_dung_dat(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; " + _tep() + NGUOI + TK % ("google", 1) + _goi(100) + "rollback;")
    assert rc == 0, err
    assert '"ten": null' in out
