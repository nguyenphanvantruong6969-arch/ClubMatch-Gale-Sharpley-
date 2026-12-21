# -*- coding: utf-8 -*-
"""UX2: bảng kết quả dựng sẵn lúc công bố (`ket_qua_cong_bo`), để trang "Kết quả của em" đọc bằng một truy vấn.

U1  Học kỳ sang PUBLISHED: mỗi học sinh x buổi một dòng, chép đúng từ lần xếp đã chọn, kèm tên học kỳ, nhãn buổi, tên các CLB của buổi.
U2  Chưa công bố thì bảng rỗng; dựng lại lần nữa không thêm dòng.
U3  RLS: học sinh chỉ thấy dòng của mình; mọi người khác (quản trị trường, trường khác, phụ huynh, cán bộ CLB,
    PA, chưa đăng nhập) không thấy gì. Không ai ghi trực tiếp.
Fixture W2 + W3 + C1. Dữ liệu MÔ PHỎNG.
"""
import json

import pytest

from test_c1_phan_bo import _lan
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

CONG_BO = ("update public.allocation_run set chosen_at = now() where term_id = '%s'; "
           "update public.term set phase = 'ALLOCATED' where id = '%s'; "
           "update public.term set phase = 'PUBLISHED' where id = '%s';" % (G["TD"], G["TD"], G["TD"]))
DOC = ("select coalesce(json_agg(json_build_object('ms', membership_id, 'term', term_name, 'buoi', day_label, 'clb', club_id, "
       "'rank', rank, 'ten', clb) order by membership_id), '[]')::text from public.ket_qua_cong_bo;")


def _doc(pg, vai, pre):  # noqa: F811
    rc, out, err = _as(pg, vai, pre, DOC)
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def test_U1_cong_bo_thi_dung_san(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s select count(*) from public.allocation_result r join public.allocation_run x "
                           "on x.id = r.run_id and x.chosen_at is not null; %s rollback;" % (_lan(pg), CONG_BO, DOC))
    assert rc == 0, err
    dong = out.splitlines()
    ds = json.loads(dong[-1])
    assert len(ds) == int(dong[-2]) == 2
    s1 = [d for d in ds if d["clb"] == G["LD"]][0]
    assert s1["term"] == "Demand" and s1["buoi"] and s1["rank"] == 1
    assert G["LD"] in s1["ten"] and G["FD"] in s1["ten"]


def test_U2_chua_cong_bo_thi_rong_va_khong_dung_hai_lan(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; %s select count(*) from public.ket_qua_cong_bo; %s "
                           "select app.dung_ket_qua_cong_bo('%s'); select count(*) from public.ket_qua_cong_bo; rollback;"
                           % (_lan(pg), CONG_BO, G["TD"]))
    assert rc == 0, err
    assert out.splitlines() == ["0", "0", "2"]


@pytest.mark.parametrize("vai,thay", [("s1", 1), ("s2", 1), ("a1", 0), ("s3", 0), ("a2", 0), ("p1", 0), ("c1", 0),
                                      ("z1", 0), ("n1", 0)])
def test_U3_ai_thay_dong_nao(pg, vai, thay):  # noqa: F811
    ds = _doc(pg, vai, _lan(pg) + CONG_BO)
    assert len(ds) == thay
    if vai in ("s1", "s2"):
        assert ds[0]["ms"] == _ms(pg, vai)


def _ms(pg, vai):  # noqa: F811
    rc, out, _ = pg.psql("select id from public.membership where user_id = '%s' and role = 'student';" % U[vai])
    return out.strip()


def test_U3_chua_dang_nhap_khong_doc(pg):  # noqa: F811
    rc, _, err = pg.psql("begin; set local role anonymous; select count(*) from public.ket_qua_cong_bo; rollback;")
    assert rc != 0 and "permission denied" in err


@pytest.mark.parametrize("vai", ["a1", "s1"])
def test_U3_khong_ghi_truc_tiep(pg, vai):  # noqa: F811
    rc, _, err = _as(pg, vai, _lan(pg) + CONG_BO, "delete from public.ket_qua_cong_bo; "
                     "insert into public.ket_qua_cong_bo (term_id, org_id, membership_id, day_id, run_id, term_name, term_created_at, "
                     "day_label) select term_id, org_id, membership_id, day_id, run_id, 'x', now(), 'y' from public.ket_qua_cong_bo limit 1;")
    assert rc != 0 and "permission denied" in err


def test_U4_chua_cong_bo_thi_ham_dung_khong_ghi(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; %s update public.allocation_run set chosen_at = now() where term_id = '%s'; "
                           "select app.dung_ket_qua_cong_bo('%s'); rollback;" % (_lan(pg), G["TD"], G["TD"]))
    assert rc == 0, err
    assert out.splitlines()[-1] == "0"


def test_U5_hoc_ky_moi_nhat_theo_ngay_tao(pg):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s select term_created_at = (select created_at from public.term where id = '%s') "
                           "from public.ket_qua_cong_bo limit 1; rollback;" % (_lan(pg), CONG_BO, G["TD"]))
    assert rc == 0, err
    assert out.splitlines()[-1] == "t"
