# -*- coding: utf-8 -*-
"""D7: truong tu dang ky, platform admin (z1) duyet. o1 = nguoi chua thuoc truong nao; slug cua O1 la 'o1'."""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, _ma
from test_w2_rls import U, _as as _as_goc, pg  # noqa: F401

XAC_MINH = "update neon_auth.\"user\" set \"emailVerified\" = true;"  # F2/S5: nop don can email da xac minh


def _as(pg, actor, pre, body):  # noqa: F811
    return _as_goc(pg, actor, XAC_MINH + pre, body)


DK = "select public.dang_ky_truong(%s, %s, 'Ha Noi', 'Hieu pho', 900, 'ghi chu')::text;"
DK_MAU = DK % ("'THPT Moi'", "'thpt-moi'")
DON = "(select id from public.school_application order by created_at desc limit 1)"


def _goi(pg, actor, pre, sql):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, sql)
    assert rc == 0, err
    return [json.loads(x) for x in out.splitlines() if x.startswith(("{", "["))]


def _co_don(ai="o1", slug="thpt-moi"):
    """pre: `ai` nop mot don (chay voi vai cua nguoi do roi tra lai vai chu), roi chu so huu ghi id don vao d7.don."""
    return ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
            "perform public.dang_ky_truong('THPT Moi', '%s', 'Ha Noi', 'Hieu pho', 900, ''); end $$; reset role; "
            "do $$ begin perform set_config('d7.don', (select id::text from public.school_application "
            "order by created_at desc limit 1), true); end $$; " % (U[ai], slug))


DON_ID = "current_setting('d7.don')::uuid"


# ------------------------------------------------------------------ nop don
def test_nop_don_va_xem(pg):  # noqa: F811
    rc, out, err = _as(pg, "o1", "", DK_MAU + "select public.don_dang_ky_cua_toi()::text; reset role; "
                       "select count(*) from public.notification where user_id = '%s' and kind = 'truong_dang_ky_moi'; "
                       "select count(*) from public.audit_log where action = 'truong_dang_ky';" % U["z1"])
    assert rc == 0, err
    dong = out.splitlines()
    assert json.loads(dong[0])["ok"]
    ds = json.loads(dong[1])["data"]
    assert len(ds) == 1 and ds[0]["trang_thai"] == "cho" and ds[0]["slug"] == "thpt-moi" and ds[0]["org_slug"] is None
    assert dong[2:] == ["1", "1"]


def test_chua_dang_nhap(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; set local role authenticated; " + DK_MAU + " rollback;")
    assert rc == 0, err
    assert _ma(json.loads(out.splitlines()[-1])) == "khong_dang_nhap"


@pytest.mark.parametrize("ten,slug,loi", [
    ("'A'", "'thpt-moi'", "du_lieu_sai"),
    ("'THPT Moi'", "'Thpt Moi'", "slug_sai"),
    ("'THPT Moi'", "'-abc'", "slug_sai"),
    ("'THPT Moi'", "'super'", "slug_sai"),
    ("'THPT Moi'", "'o1'", "slug_da_dung"),
])
def test_du_lieu_sai(pg, ten, slug, loi):  # noqa: F811
    assert _ma(_goi(pg, "o1", "", DK % (ten, slug))[0]) == loi


def test_so_hoc_sinh_sai(pg):  # noqa: F811
    q = "select public.dang_ky_truong('THPT Moi', 'thpt-moi', 'Ha Noi', 'Hieu pho', 0, '')::text;"
    assert _ma(_goi(pg, "o1", "", q)[0]) == "du_lieu_sai"


def test_slug_viet_hoa_duoc_ha_thap(pg):  # noqa: F811
    kq = _goi(pg, "o1", "", DK % ("'THPT Moi'", "' THPT-Moi '") + "select public.don_dang_ky_cua_toi()::text;")
    assert kq[0]["ok"] and kq[1]["data"][0]["slug"] == "thpt-moi"


def test_mot_don_cho_va_slug_dang_cho(pg):  # noqa: F811
    assert _ma(_goi(pg, "o1", _co_don(), DK % ("'THPT Khac'", "'thpt-khac'"))[0]) == "da_co_don_cho"
    assert _ma(_goi(pg, "s1", _co_don(), DK_MAU)[0]) == "slug_da_dung"


def test_toi_da_3_don_30_ngay(pg):  # noqa: F811
    pre = "".join(_co_don(slug="t-%d" % i) + "update public.school_application set trang_thai = 'huy';" for i in range(3))
    assert _ma(_goi(pg, "o1", pre, DK_MAU)[0]) == "qua_nhieu_don"
    cu = pre + "update public.school_application set created_at = now() - interval '31 days';"
    assert _goi(pg, "o1", cu, DK_MAU)[0]["ok"]


def test_rut_don(pg):  # noqa: F811
    q = "select public.huy_dang_ky_truong(%s)::text;" % DON_ID
    assert _ma(_goi(pg, "s1", _co_don(), q)[0]) == "khong_tim_thay"
    kq = _goi(pg, "o1", _co_don(), q + q)
    assert kq[0]["ok"] and _ma(kq[1]) == "don_da_xu_ly"


def test_chi_doc(pg):  # noqa: F811
    assert _ma(_goi(pg, "o1", BAT_CHI_DOC, DK_MAU)[0]) == "che_do_chi_doc"


# ------------------------------------------------------------------ ai thay gi
@pytest.mark.parametrize("actor,n", [("o1", "1"), ("z1", "1"), ("s1", "0"), ("a1", "0")])
def test_ai_doc_bang(pg, actor, n):  # noqa: F811
    rc, out, err = _as(pg, actor, _co_don(), "select count(*) from public.school_application;")
    assert rc == 0, err
    assert out.splitlines()[-1] == n


@pytest.mark.parametrize("sql", ["delete from public.school_application;",
                                 "update public.school_application set trang_thai = 'duyet';",
                                 "insert into public.school_application (applicant_id, ten_truong, slug, tinh, chuc_vu, so_hoc_sinh) "
                                 "values ('%s', 'abc', 'abc', 'HN', 'GV', 1);" % U["o1"]])
def test_khong_ghi_thang(pg, sql):  # noqa: F811
    rc, _, err = _as(pg, "o1", _co_don(), sql)
    assert rc != 0 and "permission denied" in err


def test_pa_xem_danh_sach(pg):  # noqa: F811
    d = _goi(pg, "z1", _co_don(), "select public.ds_don_dang_ky('cho')::text;")[0]["data"]
    assert len(d) == 1 and d[0]["ten_truong"] == "THPT Moi" and "email" in d[0]["nguoi_nop"]
    assert _goi(pg, "z1", _co_don(), "select public.ds_don_dang_ky('duyet')::text;")[0]["data"] == []
    assert len(_goi(pg, "z1", _co_don(), "select public.ds_don_dang_ky(null)::text;")[0]["data"]) == 1


@pytest.mark.parametrize("actor", ["o1", "a1", "s1"])
def test_nguoi_khac_khong_duyet(pg, actor):  # noqa: F811
    for q in ("select public.ds_don_dang_ky('cho')::text;", "select public.duyet_dang_ky_truong(%s)::text;" % DON_ID,
              "select public.tu_choi_dang_ky_truong(%s, 'x')::text;" % DON_ID):
        assert _ma(_goi(pg, actor, _co_don(), q)[0]) == "khong_du_quyen"


# ------------------------------------------------------------------ duyet / tu choi
def test_duyet_tao_truong_va_admin(pg):  # noqa: F811
    rc, out, err = _as(pg, "z1", _co_don(), "select public.duyet_dang_ky_truong(%s)::text; reset role; "
                       "select status from public.organization where slug = 'thpt-moi'; "
                       "select m.status from public.membership m join public.organization o on o.id = m.org_id "
                       " where o.slug = 'thpt-moi' and m.user_id = '%s' and m.role = 'school_admin'; "
                       "select trang_thai, org_id is not null from public.school_application; "
                       "select count(*) from public.notification where user_id = '%s' and kind = 'truong_duoc_duyet'; "
                       "select count(*) from public.audit_log where action = 'truong_duyet';" % (DON_ID, U["o1"], U["o1"]))
    assert rc == 0, err
    dong = out.splitlines()
    kq = json.loads(dong[0])
    assert kq["ok"] and kq["data"]["slug"] == "thpt-moi"
    assert dong[1:] == ["active", "active", "duyet|t", "1", "1"]


def test_duyet_doi_slug_va_admin_moi_vao_duoc(pg):  # noqa: F811
    q = "select public.duyet_dang_ky_truong(%s, 'thpt-moi-hn')::text;" % DON_ID
    rc, out, err = _as(pg, "z1", _co_don(), q + "reset role; set local role authenticated; "
                       "select set_config('request.jwt.claim.sub', '%s', true); "
                       "select public.is_member((select id from public.organization where slug = 'thpt-moi-hn'));" % U["o1"])
    assert rc == 0, err
    dong = out.splitlines()
    assert json.loads(dong[0])["data"]["slug"] == "thpt-moi-hn" and dong[-1] == "t"


def test_duyet_slug_trung(pg):  # noqa: F811
    q = "select public.duyet_dang_ky_truong(%s, 'o1')::text;" % DON_ID
    assert _ma(_goi(pg, "z1", _co_don(), q)[0]) == "slug_da_dung"


def test_khong_xu_ly_hai_lan(pg):  # noqa: F811
    q = "select public.duyet_dang_ky_truong(%s)::text;" % DON_ID
    t = "select public.tu_choi_dang_ky_truong(%s, 'trung')::text;" % DON_ID
    kq = _goi(pg, "z1", _co_don(), q + q + t)
    assert kq[0]["ok"] and _ma(kq[1]) == "don_da_xu_ly" and _ma(kq[2]) == "don_da_xu_ly"


def test_tu_choi(pg):  # noqa: F811
    t = "select public.tu_choi_dang_ky_truong(%s, %s)::text;"
    assert _ma(_goi(pg, "z1", _co_don(), t % (DON_ID, "' '"))[0]) == "can_ly_do"
    rc, out, err = _as(pg, "z1", _co_don(), t % (DON_ID, "'Chua xac minh duoc truong'") + "reset role; "
                       "select trang_thai, ly_do_tu_choi from public.school_application; "
                       "select count(*) from public.organization where slug = 'thpt-moi'; "
                       "select count(*) from public.notification where user_id = '%s' and kind = 'truong_bi_tu_choi';" % U["o1"])
    assert rc == 0, err
    dong = out.splitlines()
    assert json.loads(dong[0])["ok"] and dong[1:] == ["tu_choi|Chua xac minh duoc truong", "0", "1"]


def test_bi_tu_choi_thi_nop_lai_duoc(pg):  # noqa: F811
    pre = _co_don() + "update public.school_application set trang_thai = 'tu_choi', ly_do_tu_choi = 'x';"
    assert _goi(pg, "o1", pre, DK_MAU)[0]["ok"]


def test_duyet_khi_chi_doc(pg):  # noqa: F811
    q = "select public.duyet_dang_ky_truong(%s)::text;" % DON_ID
    assert _ma(_goi(pg, "z1", _co_don() + BAT_CHI_DOC, q)[0]) == "che_do_chi_doc"
