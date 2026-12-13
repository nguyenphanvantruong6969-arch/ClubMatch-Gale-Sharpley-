# -*- coding: utf-8 -*-
"""D5: phu huynh xem ket qua cua con qua ma lien ket hoc sinh tao.

Fixture W2/C1: s1, s2 hoc sinh O1; p1 phu huynh DA xac minh cua s1; p2 CHUA xac minh cua s2; o1 khong thuoc truong nao.
Hoc ky TD (O1): s1 vao LD, s2 vao FD. Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, MOI, _lan, _ma  # noqa: F401
from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TAO = "select public.tao_ma_phu_huynh('%s')::text;" % ORG1
MA = "current_setting('d5.ma')"  # ma moi nhat, chu so huu doc san trong pre (vai khac khong doc duoc bang)
CONG_BO = (_lan(None) + "update public.allocation_run set chosen_at = now() where id = %s; "
           "update public.term set phase = 'PUBLISHED' where id = '%s';" % (MOI, G["TD"]))


def _goi(pg, actor, pre, sql):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, sql)
    assert rc == 0, err
    return [json.loads(x) for x in out.splitlines() if x.startswith(("{", "["))]


def _co_ma(hs="s1"):
    """pre: hoc sinh hs tao mot ma (chay voi vai cua em roi tra lai vai chu)."""
    return ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
            "perform public.tao_ma_phu_huynh('%s'); end $$; reset role; "
            "do $$ begin perform set_config('d5.ma', (select ma from public.parent_link_code "
            "order by created_at desc limit 1), true); end $$; " % (U[hs], ORG1))


def _lk(dong_y="true", ma=MA):
    return "select public.lien_ket_phu_huynh(%s, %s)::text;" % (ma, dong_y)


# ------------------------------------------------------------------ ma
def test_hoc_sinh_tao_va_xem_ma(pg):  # noqa: F811
    kq = _goi(pg, "s1", "", TAO + "select public.phu_huynh_cua_em('%s')::text;" % ORG1)
    assert kq[0]["ok"] and len(kq[0]["data"]["ma"]) == 8
    d = kq[1]["data"]
    assert [m["ma"] for m in d["ma"]] == [kq[0]["data"]["ma"]]
    assert [p["user_id"] for p in d["phu_huynh"]] == [U["p1"]]


@pytest.mark.parametrize("actor", ["a1", "p1", "c1", "s3", "o1"])
def test_khong_phai_hoc_sinh_truong_khong_tao(pg, actor):  # noqa: F811
    assert _ma(_goi(pg, actor, "", TAO)[0]) == "khong_du_quyen"


def test_toi_da_5_ma(pg):  # noqa: F811
    kq = _goi(pg, "s1", "", TAO * 6)
    assert all(k["ok"] for k in kq[:5]) and _ma(kq[5]) == "qua_nhieu_ma"


def test_chi_hoc_sinh_thay_ma_cua_minh(pg):  # noqa: F811
    for actor, n in (("s1", "1"), ("s2", "0"), ("a1", "0"), ("p1", "0"), ("z1", "0")):
        rc, out, err = _as(pg, actor, _co_ma(), "select count(*) from public.parent_link_code;")
        assert rc == 0, err
        assert out.splitlines()[-1] == n, actor


def test_huy_ma(pg):  # noqa: F811
    q = "select public.huy_ma_phu_huynh((select id from public.parent_link_code limit 1))::text;"
    assert _ma(_goi(pg, "s2", _co_ma(), q)[0]) == "khong_du_quyen"
    kq = _goi(pg, "s1", _co_ma(), q + q)
    assert kq[0]["ok"] and _ma(kq[1]) == "ma_ph_da_dung"


# ------------------------------------------------------------------ lien ket
def test_phu_huynh_lien_ket(pg):  # noqa: F811
    rc, out, err = _as(pg, "o1", _co_ma("s2"), _lk() + "reset role; "
                       "select verified_at is not null from public.guardian_link where parent_user_id = '%s' and student_user_id = '%s'; "
                       "select status from public.membership where user_id = '%s' and org_id = '%s' and role = 'parent'; "
                       "select count(*) from public.consent where user_id = '%s' and kind = 'parent' and subject_user_id = '%s'; "
                       "select count(*) from public.notification where user_id = '%s' and kind = 'phu_huynh_lien_ket'; "
                       "select count(*) from public.audit_log where action = 'lien_ket_phu_huynh'; "
                       "select used_by = '%s' from public.parent_link_code;"
                       % (U["o1"], U["s2"], U["o1"], ORG1, U["o1"], U["s2"], U["s2"], U["o1"]))
    assert rc == 0, err
    dong = out.splitlines()
    kq = json.loads(dong[0])
    assert kq["ok"] and kq["data"]["org"] == "o1" and kq["data"]["con_duoi_18"] is False
    assert dong[1:] == ["t", "active", "1", "1", "1", "t"]


def test_con_duoi_18_va_khong_biet_nam_sinh(pg):  # noqa: F811
    for nam, tre in (("2012", True), ("null", True)):
        pre = "update public.profile set dob_year = %s where user_id = '%s';" % (nam, U["s2"]) + _co_ma("s2")
        assert _goi(pg, "o1", pre, _lk())[0]["data"]["con_duoi_18"] is tre


@pytest.mark.parametrize("ma,loi", [("'abc'", "ma_ph_khong_hop_le"), ("'ABCDEFGH'", "ma_ph_khong_hop_le"), ("null", "ma_ph_khong_hop_le")])
def test_ma_sai(pg, ma, loi):  # noqa: F811
    assert _ma(_goi(pg, "o1", _co_ma(), _lk(ma=ma))[0]) == loi


def test_ma_chu_thuong_va_khoang_trang_van_nhan(pg):  # noqa: F811
    assert _goi(pg, "o1", _co_ma(), _lk(ma="' ' || lower(%s) || ' '" % MA))[0]["ok"]


def test_can_dong_y_va_khong_ghi_gi(pg):  # noqa: F811
    rc, out, err = _as(pg, "o1", _co_ma(), _lk("false") + "reset role; select count(*) from public.guardian_link "
                       "where parent_user_id = '%s'; select count(*) from public.parent_link_code where used_at is not null;" % U["o1"])
    assert rc == 0, err
    dong = out.splitlines()
    assert _ma(json.loads(dong[0])) == "can_dong_y" and dong[1:] == ["0", "0"]


def test_ma_dung_mot_lan_het_han_tu_lien_ket(pg):  # noqa: F811
    kq = _goi(pg, "o1", _co_ma(), _lk() + _lk())
    assert kq[0]["ok"] and _ma(kq[1]) == "ma_ph_khong_hop_le"
    het = _co_ma() + "update public.parent_link_code set het_han = now() - interval '1 minute';"
    assert _ma(_goi(pg, "o1", het, _lk())[0]) == "ma_ph_khong_hop_le"
    assert _ma(_goi(pg, "s1", _co_ma(), _lk())[0]) == "khong_tu_lien_ket"


def test_hoc_sinh_roi_truong_ma_vo_hieu(pg):  # noqa: F811
    pre = _co_ma() + "update public.membership set status = 'left' where user_id = '%s' and role = 'student';" % U["s1"]
    assert _ma(_goi(pg, "o1", pre, _lk())[0]) == "ma_ph_khong_hop_le"


def test_chi_doc(pg):  # noqa: F811
    assert _ma(_goi(pg, "s1", BAT_CHI_DOC, TAO)[0]) == "che_do_chi_doc"
    assert _ma(_goi(pg, "o1", _co_ma() + BAT_CHI_DOC, _lk())[0]) == "che_do_chi_doc"


@pytest.mark.parametrize("sql", ["delete from public.parent_link_code;",
                                 "insert into public.parent_link_code (org_id, student_user_id, ma, het_han) "
                                 "values ('%s', '%s', 'ABCDEFGH', now());" % (ORG1, U["s1"])])
def test_khong_ghi_thang(pg, sql):  # noqa: F811
    rc, _, err = _as(pg, "s1", "", sql)
    assert rc != 0 and "permission denied" in err


# ------------------------------------------------------------------ go lien ket
@pytest.mark.parametrize("actor", ["p1", "s1"])
def test_mot_trong_hai_ben_go(pg, actor):  # noqa: F811
    rc, out, err = _as(pg, actor, "", "select public.bo_lien_ket_phu_huynh('%s', '%s')::text; reset role; "
                       "select count(*) from public.guardian_link where parent_user_id = '%s';" % (U["p1"], U["s1"], U["p1"]))
    assert rc == 0, err
    dong = out.splitlines()
    assert json.loads(dong[0])["ok"] and dong[1] == "0"


@pytest.mark.parametrize("actor", ["s2", "a1", "o1"])
def test_nguoi_khac_khong_go(pg, actor):  # noqa: F811
    assert _ma(_goi(pg, actor, "", "select public.bo_lien_ket_phu_huynh('%s', '%s')::text;" % (U["p1"], U["s1"]))[0]) == "khong_du_quyen"


def test_go_khi_khong_co(pg):  # noqa: F811
    assert _ma(_goi(pg, "p1", "", "select public.bo_lien_ket_phu_huynh('%s', '%s')::text;" % (U["p1"], U["s2"]))[0]) == "khong_tim_thay"


# ------------------------------------------------------------------ xem ket qua
CON = "select public.con_cua_toi()::text;"


def test_phu_huynh_thay_ket_qua_con_sau_cong_bo(pg):  # noqa: F811
    d = _goi(pg, "p1", CONG_BO, CON)[0]["data"]
    assert len(d) == 1 and d[0]["student_user_id"] == U["s1"] and d[0]["org"]["slug"] == "o1"
    hk = d[0]["hoc_ky"]
    assert hk["id"] == G["TD"] and len(hk["buoi"]) == 1
    b = hk["buoi"][0]
    assert b["rank"] == 1 and b["club_name"] and (b["co_mat"], b["vang"], b["vang_phep"]) == (0, 0, 0)


def test_truoc_cong_bo_chua_co_hoc_ky(pg):  # noqa: F811
    d = _goi(pg, "p1", _lan(None) + "update public.allocation_run set chosen_at = now() where id = %s;" % MOI, CON)[0]["data"]
    assert d[0]["hoc_ky"] is None


@pytest.mark.parametrize("actor", ["p2", "o1", "s1", "a1"])
def test_chua_xac_minh_hoac_nguoi_khac_khong_thay(pg, actor):  # noqa: F811
    assert _goi(pg, actor, CONG_BO, CON)[0]["data"] == []


def test_lien_ket_xong_thay_ngay(pg):  # noqa: F811
    d = _goi(pg, "o1", CONG_BO + _co_ma("s2"), _lk() + CON)[1]["data"]
    assert [x["student_user_id"] for x in d] == [U["s2"]] and d[0]["hoc_ky"]["buoi"][0]["rank"] is None


def test_khong_mo_rong_quyen_doc_bang(pg):  # noqa: F811
    """Lien ket xong, phu huynh van khong doc thang allocation_result (chi qua con_cua_toi)."""
    rc, out, err = _as(pg, "o1", CONG_BO + _co_ma("s2"), _lk() + "select count(*) from public.allocation_result;")
    assert rc == 0, err
    assert out.splitlines()[-1] == "0"
