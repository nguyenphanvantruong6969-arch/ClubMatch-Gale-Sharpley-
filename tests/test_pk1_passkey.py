# -*- coding: utf-8 -*-
"""PK1 lô 1: bảng và hàm passkey (app.pk_*). Chạy trên Postgres thường như ma trận RLS. Dữ liệu MÔ PHỎNG.

Mỗi lần thử nằm trong một giao dịch bị huỷ; các lệnh nối tiếp nhau trong cùng giao dịch.
"""
import json

import pytest

from test_w2_rls import U, pg  # noqa: F401

P1 = "11" * 32   # băm bằng chứng của phiên 1
P2 = "22" * 32   # phiên khác của cùng người
CRED = "credential_AAAAAAAAAAAA"
CRED2 = "credential_BBBBBBBBBBBB"
BANG = ["passkey", "passkey_thach", "passkey_bang_chung", "passkey_ma_du_phong", "passkey_thu"]


def _them(phien=P1, cred=CRED, user="c1"):
    return "select app.pk_them_khoa('%s', '%s', '%s', 'cHVi', 0, 'dong_bo', '{internal}', 'Máy của tôi')::text;" % (U[user], phien, cred)


def _goi(ten, *tham, user="c1"):
    ds = ", ".join(["'%s'" % U[user]] + [t if t.startswith("array") or (t.isdigit() and len(t) < 5) else "'%s'" % t for t in tham])
    return "select app.%s(%s)::text;" % (ten, ds)


def _chay(pg, *lenh, truoc=""):  # noqa: F811
    """Chạy nối tiếp bằng service_role; trả danh sách kết quả jsonb của từng lệnh có in ra."""
    rc, out, err = pg.psql("begin; %s set local role service_role; %s rollback;" % (truoc, " ".join(lenh)))
    assert rc == 0, err
    return [json.loads(d) for d in out.splitlines() if d.startswith("{")]


def _ma(kq):
    return None if kq["ok"] else kq["errors"][0]["code"]


def test_khoa_dau_tien_ghi_bang_chung_cho_dung_phien(pg):  # noqa: F811
    them, tt, khac = _chay(pg, _them(), _goi("pk_trang_thai", P1), _goi("pk_trang_thai", P2))
    assert them["ok"]
    assert tt["data"]["da_xac_nhan"] is True and tt["data"]["can_bo"] is True
    assert [k["ten"] for k in tt["data"]["khoa"]] == ["Máy của tôi"]
    assert khac["data"]["da_xac_nhan"] is False


def test_bang_chung_cua_nguoi_khac_khong_dung_duoc(pg):  # noqa: F811
    _, cua_a1 = _chay(pg, _them(), _goi("pk_trang_thai", P1, user="a1"))
    assert cua_a1["data"]["da_xac_nhan"] is False and cua_a1["data"]["khoa"] == []


def test_hoc_sinh_khong_phai_can_bo(pg):  # noqa: F811
    (tt,) = _chay(pg, _goi("pk_trang_thai", P1, user="s1"))
    assert tt["data"]["can_bo"] is False


def test_da_co_khoa_thi_phien_chua_xac_nhan_khong_doi_duoc_gi(pg):  # noqa: F811
    r = _chay(pg, _them(), _them(P2, CRED2),
              "select app.pk_tao_ma('%s', '%s', array['%s'])::text;" % (U["c1"], P2, "aa" * 32),
              "select app.pk_doi_ten('%s', '%s', id, 'x')::text from public.passkey;" % (U["c1"], P2),
              "select app.pk_go_khoa('%s', '%s', id)::text from public.passkey;" % (U["c1"], P2))
    assert [_ma(x) for x in r] == [None] + ["pk_can_xac_nhan"] * 4


def test_khoa_trung_va_toi_da_muoi_khoa(pg):  # noqa: F811
    them = [_them(cred="credential_%015d" % i) for i in range(10)]
    r = _chay(pg, *them, _them(cred="credential_%015d" % 3), _them(cred="credential_%015d" % 99))
    assert all(x["ok"] for x in r[:10])
    assert _ma(r[10]) == "pk_qua_nhieu_khoa" and _ma(r[11]) == "pk_qua_nhieu_khoa"
    a, b = _chay(pg, _them(), _them(user="a1"))
    assert a["ok"] and _ma(b) == "pk_khoa_da_co"


def test_loi_thach_chi_dung_mot_lan_va_gan_voi_phien(pg):  # noqa: F811
    th = "c" * 43
    tao = _goi("pk_tao_thach", P1, "xac_nhan", th)
    r = _chay(pg, tao, _goi("pk_dung_thach", P2, "xac_nhan"), _goi("pk_dung_thach", P1, "dang_ky"),
              _goi("pk_dung_thach", P1, "xac_nhan", user="a1"), _goi("pk_dung_thach", P1, "xac_nhan"),
              _goi("pk_dung_thach", P1, "xac_nhan"))
    assert [_ma(x) for x in r] == [None, "pk_het_han", "pk_het_han", "pk_het_han", None, "pk_het_han"]
    assert r[4]["data"] == th


def test_loi_thach_het_han(pg):  # noqa: F811
    het = ("insert into public.passkey_thach (user_id, phien, loai, thach, het_luc) values "
           "('%s', decode('%s','hex'), 'xac_nhan', '%s', now() - interval '1 second');" % (U["c1"], P1, "d" * 43))
    (r,) = _chay(pg, _goi("pk_dung_thach", P1, "xac_nhan"), truoc=het)
    assert _ma(r) == "pk_het_han"


def test_xac_nhan_doi_dem_va_ghi_bang_chung(pg):  # noqa: F811
    r = _chay(pg, _them(),
              _goi("pk_xac_nhan", P2, CRED, "0", "7"),
              _goi("pk_xac_nhan", P2, CRED, "0", "7"),          # số đếm cũ đã đổi
              _goi("pk_xac_nhan", P2, CRED, "7", "8", user="a1"),  # khoá của người khác
              _goi("pk_trang_thai", P2))
    assert [_ma(x) for x in r[:4]] == [None, None, "pk_khong_xac_nhan_duoc", "pk_khong_xac_nhan_duoc"]
    assert r[4]["data"]["da_xac_nhan"] is True and r[4]["data"]["khoa"][0]["counter"] == 7


def test_bang_chung_het_han_sau_tam_gio(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; set local role service_role; %s "
                           "select round(extract(epoch from (het_luc - tao_luc))) from public.passkey_bang_chung; "
                           "update public.passkey_bang_chung set het_luc = now() - interval '1 second'; "
                           "%s rollback;" % (_them(), _goi("pk_trang_thai", P1)))
    assert rc == 0, err
    dong = out.splitlines()
    assert dong[1] == "28800" and json.loads(dong[2])["data"]["da_xac_nhan"] is False


def test_go_khoa_bo_bang_chung_phien_khac_va_moi_ma(pg):  # noqa: F811
    go = "select app.pk_go_khoa('%s', '%s', id)::text from public.passkey where credential_id = '%s';"
    tt1, tt2 = _goi("pk_trang_thai", P1), _goi("pk_trang_thai", P2)
    r = _chay(pg, _them(), _them(cred=CRED2), _goi("pk_xac_nhan", P2, CRED, "0", "1"),
              "select app.pk_tao_ma('%s', '%s', array['%s'])::text;" % (U["c1"], P1, "aa" * 32),
              go % (U["c1"], P1, CRED), tt1, tt2, go % (U["c1"], P1, CRED2), tt1)
    assert r[5]["data"]["da_xac_nhan"] is True and r[6]["data"]["da_xac_nhan"] is False and r[5]["data"]["so_ma_con"] == 0
    assert r[8]["data"] == {**r[8]["data"], "khoa": [], "so_ma_con": 0, "da_xac_nhan": False}


def test_ma_khoi_phuc_dung_mot_lan_va_toi_da_nam_lan_thu(pg):  # noqa: F811
    tao = "select app.pk_tao_ma('%s', '%s', array['%s','%s'])::text;" % (U["c1"], P1, "aa" * 32, "bb" * 32)
    dung = lambda m: _goi("pk_dung_ma", P2, m)  # noqa: E731
    r = _chay(pg, _them(), tao, dung("aa" * 32), _goi("pk_trang_thai", P2), dung("aa" * 32), dung("cc" * 32),
              dung("cc" * 32), dung("cc" * 32), dung("bb" * 32))
    assert r[2]["ok"] and r[3]["data"]["da_xac_nhan"] is True and r[3]["data"]["so_ma_con"] == 1
    assert [_ma(x) for x in r[4:]] == ["pk_ma_sai"] * 4 + ["pk_thu_qua_nhieu"]


def test_dang_xuat_xoa_bang_chung_cua_dung_phien(pg):  # noqa: F811
    r = _chay(pg, _them(), _goi("pk_xac_nhan", P2, CRED, "0", "1"), _goi("pk_xoa_bang_chung", P1),
              _goi("pk_trang_thai", P1), _goi("pk_trang_thai", P2))
    assert r[3]["data"]["da_xac_nhan"] is False and r[4]["data"]["da_xac_nhan"] is True


@pytest.mark.parametrize("vai", ["anon", "a1", "c1", "z1"])
def test_vai_api_khong_ghi_bang_nao_va_khong_goi_ham_nao(pg, vai):  # noqa: F811
    for bang in BANG:
        rc, _, _ = pg.as_actor(vai, "delete from public.%s;" % bang)
        assert rc != 0, "%s xoa duoc %s" % (vai, bang)
        if bang != "passkey":
            rc, _, _ = pg.as_actor(vai, "select 1 from public.%s;" % bang)
            assert rc != 0, "%s doc duoc %s" % (vai, bang)
    for goi in (_them(user="a1"), _goi("pk_trang_thai", P1), _goi("pk_dung_ma", P1, "aa" * 32), _goi("pk_xoa_bang_chung", P1)):
        rc, _, err = pg.as_actor(vai, goi)
        assert rc != 0 and "permission denied" in err


def test_moi_nguoi_chi_doc_ten_khoa_cua_minh(pg):  # noqa: F811
    cot = "select count(*) from public.passkey;"
    ghi = ("insert into public.passkey (user_id, credential_id, public_key, loai, ten) "
           "values ('%s', '%s', 'cHVi', 'dong_bo', 'x');" % (U["c1"], CRED))
    for vai, mong in (("c1", "1"), ("a1", "0")):
        rc, out, err = pg.psql("begin; %s set local role authenticated; "
                               "set local request.jwt.claim.sub = '%s'; %s rollback;" % (ghi, U[vai], cot))
        assert rc == 0 and out == mong, err
    rc, _, _ = pg.as_actor("c1", "select public_key from public.passkey;")
    assert rc != 0


def test_xoa_tai_khoan_thi_xoa_ca_passkey(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; insert into neon_auth.\"user\" (id, email) values ('%s', 'pk@t.test'); "
                           "insert into public.passkey (user_id, credential_id, public_key, loai, ten) "
                           "values ('%s', '%s', 'cHVi', 'dong_bo', 'x'); "
                           "delete from neon_auth.\"user\" where id = '%s'; select count(*) from public.passkey; rollback;"
                           % ("00000000-0000-0000-0000-00000000abcd", "00000000-0000-0000-0000-00000000abcd", CRED,
                              "00000000-0000-0000-0000-00000000abcd"))
    assert rc == 0 and out == "0", err


def test_khong_phai_can_bo_thi_csdl_khong_nhan_khoa(pg):  # noqa: F811
    (r,) = _chay(pg, _them(user="s1"))
    assert _ma(r) == "khong_du_quyen"


def test_transports_chi_giu_gia_tri_biet_truoc(pg):  # noqa: F811
    them = _them().replace("'{internal}'", "'{internal,internal,la,usb}'")
    _, tt = _chay(pg, them, _goi("pk_trang_thai", P1))
    assert sorted(tt["data"]["khoa"][0]["transports"]) == ["internal", "usb"]


def test_dong_phien_bo_bang_chung_cua_phien_do(pg):  # noqa: F811
    t1, t2 = "aa" * 32, "bb" * 32
    lenh = [_them(), _goi("pk_gan_phien", P1, t1), _goi("pk_xac_nhan", P2, CRED, "0", "1"), _goi("pk_gan_phien", P2, t2)]
    tt1, tt2 = _goi("pk_trang_thai", P1), _goi("pk_trang_thai", P2)
    r = _chay(pg, *lenh, _goi("pk_dong_phien", t2), tt1, tt2)
    assert r[5]["data"]["da_xac_nhan"] is True and r[6]["data"]["da_xac_nhan"] is False
    r = _chay(pg, *lenh, _goi("pk_dong_phien_khac", P2), tt1, tt2)
    assert r[5]["data"]["da_xac_nhan"] is False and r[6]["data"]["da_xac_nhan"] is True
