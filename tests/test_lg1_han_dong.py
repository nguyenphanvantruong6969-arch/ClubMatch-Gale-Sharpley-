# -*- coding: utf-8 -*-
"""LG1: hạn đóng đăng ký (`term.closes_at`) được máy chủ thực thi. Dữ liệu MÔ PHỎNG trong CSDL tạm."""
import json

from test_w2_rls import U, pg  # noqa: F401
from test_w3_l4 import _ngay
from test_w3_rls import G, du_lieu_w3  # noqa: F401


def _sql(pg, cau):  # noqa: F811
    rc, out, err = pg.psql(cau)
    assert rc == 0, err
    return out.splitlines()


def _han(pg, bieu_thuc, phase="OPEN"):  # noqa: F811
    _sql(pg, "set session_replication_role = replica; update public.term set phase = '%s', closes_at = %s, "
             "phase_changed_at = now() - interval '6 days' where id = '%s';" % (phase, bieu_thuc, G["TO"]))


def _goi(pg, vai, goi):  # noqa: F811
    cau = ("begin; set local role authenticated; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
           "end $x$; select (%s)::text; rollback;" % (U[vai], goi))
    return json.loads([d for d in _sql(pg, cau) if d.startswith("{")][0])


def _nop(pg):  # noqa: F811
    return _goi(pg, "s5", "public.luu_dang_ky('%s', '%s'::jsonb, false)" % (G["TO"], json.dumps(_ngay())))


def _loi(kq):
    return [] if kq["ok"] else [e["code"] for e in kq["errors"]]


def test_qua_han_thi_may_chu_tu_choi(pg):  # noqa: F811
    _han(pg, "now() - interval '1 minute'")
    assert _loi(_nop(pg)) == ["het_han_dang_ky"]


def test_con_han_hoac_khong_dat_han_thi_nhu_cu(pg):  # noqa: F811
    for han in ("now() + interval '1 day'", "null"):
        _han(pg, han)
        assert _loi(_nop(pg)) == []


def test_ghi_thang_qua_data_api_cung_bi_chan(pg):  # noqa: F811
    _han(pg, "now() - interval '1 minute'")
    rc, _, err = pg.psql(
        "begin; set local role authenticated; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $x$; "
        "insert into public.registration (term_id, membership_id, status) select '%s', id, 'draft' from public.membership "
        "where user_id = '%s' and role = 'student'; rollback;" % (U["s5"], G["TO"], U["s5"]))
    assert rc != 0 and "row-level security" in err


def test_han_gan_hon_5_ngay_thi_chua_mo_duoc(pg):  # noqa: F811
    def ma(han):
        _han(pg, han, "PRECHECK")
        return _loi(_goi(pg, "a1", "public.kiem_tra_chuyen('%s', 'OPEN')" % G["TO"]))

    assert "han_dong_qua_gan" in ma("now() + interval '2 days'")
    assert "han_dong_qua_gan" not in ma("now() + interval '6 days'")
    assert "han_dong_qua_gan" not in ma("null")


def test_qua_han_thi_khong_nhac_nop(pg):  # noqa: F811
    _han(pg, "now() - interval '1 minute'")
    assert _loi(_goi(pg, "a1", "public.nhac_dang_ky('%s')" % G["TO"])) == ["het_han_dang_ky"]


def test_nhac_nop_giu_quyen_mo_khoa_khan(pg):  # noqa: F811
    """LG1 thay ham nhac_dang_ky: phai giu dieu kien cua LT4, quyen quan tri nen tang chi khi dang mo khoa khan."""
    rc, out, err = pg.psql("select prosrc from pg_proc where proname = 'nhac_dang_ky';", migration=True)
    assert rc == 0, err
    assert "app.pa_mo_khoa(v_org)" in out and "is_platform_admin" not in out
