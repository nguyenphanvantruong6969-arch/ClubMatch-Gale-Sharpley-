# -*- coding: utf-8 -*-
"""A5: thoa thuan du lieu cua truong (ky_thoa_thuan_du_lieu) va cong PRECHECK -> OPEN; dong y dieu khoan/quyen rieng tu.

Dung fixture cua tests/test_w3_rls.py (truong O1 chua ky thoa thuan; hoc ky TP dang PRECHECK).
Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

import pytest
from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401


def _ky(pg, actor, org=ORG1, ban="2026-12-v1", ten="Nguyen Van A", chuc="Hieu truong", sau=""):  # noqa: F811
    rc, out, err = _as(pg, actor, "", "select public.ky_thoa_thuan_du_lieu('%s', %s, %s, %s)::text;" % (
        org, "null" if ban is None else "'%s'" % ban, "'%s'" % ten, "'%s'" % chuc) + sau)
    assert rc == 0, err
    lines = out.splitlines()
    return json.loads(lines[0]), lines[1:]


def test_admin_ky_dat_moc_ghi_consent_va_nhat_ky(pg):  # noqa: F811
    sau = ("reset role; select (data_consent_signed_at is not null)::text from public.organization where id = '%s';"
           "select count(*) from public.consent where org_id = '%s' and kind = 'school_data' and version = '2026-12-v1' and user_id = '%s';"
           "select after ->> 'signer_title' from public.audit_log where action = 'ky_thoa_thuan_du_lieu' and org_id = '%s';"
           % (ORG1, ORG1, U["a1"], ORG1))
    kq, du = _ky(pg, "a1", sau=sau)
    assert kq["ok"] and kq["data"]["version"] == "2026-12-v1"
    assert du == ["true", "1", "Hieu truong"]


@pytest.mark.parametrize("actor", ["s1", "c1", "a2", "x1", "p1", "o1"])
def test_chi_admin_active_cua_truong_ky_duoc(pg, actor):  # noqa: F811
    kq, du = _ky(pg, actor, sau="reset role; select (data_consent_signed_at is null)::text from public.organization where id = '%s';" % ORG1)
    assert [e["code"] for e in kq["errors"]] == ["khong_du_quyen"] and du == ["true"]


def test_admin_truong_khac_khong_ky_ho(pg):  # noqa: F811
    kq, _ = _ky(pg, "a1", org=ORG2)
    assert kq["errors"][0]["code"] == "khong_du_quyen"


@pytest.mark.parametrize("ban,ten,chuc", [(None, "A", "B"), ("co dau cach", "A", "B"), ("v1", "", "B"), ("v1", "A", "   ")])
def test_du_lieu_sai_bi_tu_choi(pg, ban, ten, chuc):  # noqa: F811
    kq, _ = _ky(pg, "a1", ban=ban, ten=ten, chuc=chuc)
    assert kq["errors"][0]["code"] == "du_lieu_sai"


def test_nguoi_dung_khong_tu_them_consent_school_data(pg):  # noqa: F811
    for actor in ("a1", "s1"):
        rc, _, _ = _as(pg, actor, "", "insert into public.consent (user_id, org_id, kind, version) values ('%s', '%s', 'school_data', 'v1');"
                       % (U[actor], ORG1))
        assert rc != 0


def test_dong_y_tos_privacy_cua_chinh_minh_van_duoc(pg):  # noqa: F811
    rc, out, err = _as(pg, "o1", "", "insert into public.consent (user_id, kind, version) values ('%s', 'tos', 't1'), ('%s', 'privacy', 'p1');"
                       "select count(*) from public.consent where user_id = '%s';" % (U["o1"], U["o1"], U["o1"]))
    assert rc == 0, err
    assert out.endswith("2")


def _kt(pg, pre):  # noqa: F811
    rc, out, err = _as(pg, "a1", pre, "select public.kiem_tra_chuyen('%s', 'OPEN')::text;" % G["TP"])
    assert rc == 0, err
    return [e["code"] for e in json.loads(out.splitlines()[-1])["errors"]]


def test_mo_cong_can_thoa_thuan_loi_o_cuoi_va_het_khi_da_ky(pg):  # noqa: F811
    chua = _kt(pg, "")
    assert chua[-1] == "chua_ky_thoa_thuan_du_lieu"
    da = _kt(pg, "update public.organization set data_consent_signed_at = now() where id = '%s';" % ORG1)
    assert "chua_ky_thoa_thuan_du_lieu" not in da and da == chua[:-1]


def test_admin_khong_sua_thang_moc_ky(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", "", "update public.organization set data_consent_signed_at = now() where id = '%s';" % ORG1)
    assert rc != 0
