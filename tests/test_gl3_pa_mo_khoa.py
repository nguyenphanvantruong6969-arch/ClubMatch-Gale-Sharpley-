"""GL3: quản trị nền tảng (PA) CHƯA mở khoá khẩn thì không xếp, không chạy vòng 2, không xuất dữ liệu của trường nào.

LT4 chốt: PA mặc định không đọc dữ liệu học sinh; muốn can thiệp một trường phải mở khoá khẩn (lý do, 1 giờ).
Fixture W2 mở khoá sẵn cho `z1`; các test dưới đóng khoá trong giao dịch rồi mới gọi. Dữ liệu MÔ PHỎNG.
"""
import json

import pytest

from test_w2_rls import ORG1, U, pg  # noqa: F401

TERM = "00000000-0000-4000-8000-000000c13001"
DONG_KHOA = "update public.mo_khoa_khan set dong_luc = now() where pa_user_id = '%s';" % U["z1"]


@pytest.fixture(scope="module")
def csdl(pg):  # noqa: F811
    rc, _, err = pg.psql("set session_replication_role = replica;"
                         "insert into public.term (id, org_id, name, phase) values ('%s', '%s', 'GL3 pa', 'PUBLISHED');"
                         % (TERM, ORG1))
    assert rc == 0, err
    return pg


def _goi(pg, cau, khoa_mo, giai_doan="PUBLISHED"):  # noqa: F811
    """Gọi bằng vai authenticated của z1, rồi huỷ giao dịch."""
    truoc = "set local session_replication_role = replica; update public.term set phase = '%s' where id = '%s';" % (
        giai_doan, TERM) + ("" if khoa_mo else DONG_KHOA) + "set local session_replication_role = origin;"
    sql = ("begin; %s select set_config('request.jwt.claim.sub', '%s', true); set local role authenticated;"
           " select 'KQ:' || (%s)::text; rollback;") % (truoc, U["z1"], cau)
    rc, out, err = pg.psql(sql)
    assert rc == 0, err
    return json.loads(out.split("KQ:", 1)[1].splitlines()[0])


def _ma_loi(kq):
    return [e["code"] for e in kq["errors"]]


CAU = {
    "mo_vong_2": ("public.mo_vong_2('%s', null, 'chua_co_cho', false, null)" % TERM, "PUBLISHED"),
    "mo_doi_clb": ("public.mo_vong_2('%s', null, 'doi_clb', true, null)" % TERM, "MONITORING"),
    "dong_vong_2": ("public.dong_vong_2('%s', 'chua_co_cho')" % TERM, "PUBLISHED"),
    "dong_doi_clb": ("public.dong_vong_2('%s', 'doi_clb')" % TERM, "MONITORING"),
    "xuat_nghien_cuu": ("public.xuat_nghien_cuu('%s')" % TERM, "PUBLISHED"),
}


@pytest.mark.parametrize("ten", sorted(CAU))
def test_pa_chua_mo_khoa_bi_chan(csdl, ten):
    cau, gd = CAU[ten]
    assert _ma_loi(_goi(csdl, cau, khoa_mo=False, giai_doan=gd)) == ["khong_du_quyen"]


@pytest.mark.parametrize("ten", sorted(CAU))
def test_pa_dang_mo_khoa_van_lam_duoc(csdl, ten):
    cau, gd = CAU[ten]
    assert "khong_du_quyen" not in _ma_loi(_goi(csdl, cau, khoa_mo=True, giai_doan=gd))


@pytest.mark.parametrize("ham", ["kiem_tra_xep", "kiem_tra_vong2", "kiem_tra_doi_clb"])
def test_cong_kiem_cua_may_chu_theo_khoa(csdl, ham):
    """Ba hàm kiểm mà máy chủ (service_role) gọi với uid người bấm: cùng luật khoá."""
    gd = {"kiem_tra_xep": "CLOSED", "kiem_tra_vong2": "PUBLISHED", "kiem_tra_doi_clb": "MONITORING"}[ham]
    for khoa_mo, doi in ((False, "khong_du_quyen"), (True, None)):
        sql = ("begin; set local session_replication_role = replica; update public.term set phase = '%s' where id = '%s';"
               "%s select 'KQ:' || coalesce(app.%s('%s', '%s') ->> 'code', '-'); rollback;") % (
                   gd, TERM, "" if khoa_mo else DONG_KHOA, ham, TERM, U["z1"])
        rc, out, err = csdl.psql(sql)
        assert rc == 0, err
        assert out.split("KQ:", 1)[1].splitlines()[0] == (doi or "-"), (ham, khoa_mo)
