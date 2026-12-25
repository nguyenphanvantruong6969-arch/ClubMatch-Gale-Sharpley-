# -*- coding: utf-8 -*-
"""GL4: tên học sinh và tên giáo viên không được bỏ trống khi trường đã có tên.

Học sinh trong danh sách trường KHÔNG có dòng `profile` (DT2 cố ý), tên nằm ở `roster_entry`; năm hàm chỉ đọc `profile` nên
phụ huynh, quản trị và giáo viên chấm thấy tên trống. Giáo viên đăng nhập bằng mã email thì tài khoản không có tên nên ô chọn
giáo viên chỉ hiện 8 ký tự của mã: `ten_nhan_su` trả tên, hoặc email, cho quản trị của đúng trường. Dữ liệu MÔ PHỎNG.
"""
import json

import pytest

from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TEN = "Nguyễn Trong Danh Sách"
TD = G["TD"]
MS = "(select id from public.membership where user_id = '%s' and role = 'student')"
THU_THACH = "00000000-0000-4000-8000-0000000000e4"
KHONG_TEN = ("set local session_replication_role = replica; "
             "update public.profile set full_name = '' where user_id = '%(s1)s'; "
             "insert into public.roster_entry (org_id, student_code, full_name, claimed_by) "
             "values ('%(O1)s', 'S001', '%(ten)s', '%(s1)s'); " % {"s1": U["s1"], "O1": ORG1, "ten": TEN})
KHIEU_NAI = ("insert into public.appeal (term_id, org_id, membership_id, loai, noi_dung) "
             "values ('%s', '%s', %s, 'diem_sai', 'Điểm ghi thiếu mười điểm.'); " % (TD, ORG1, MS % U["s1"]))
THI = ("insert into public.challenge (id, club_id, kind, duration_sec, opens_at, closes_at) "
       "values ('%s', '%s', 'QUIZ', 600, now() - interval '1 day', now() + interval '1 day'); "
       % (THU_THACH, G["L1"]))
XOA = ("insert into public.yeu_cau_xoa (org_id, membership_id, student_user_id, yeu_cau_boi, vai, xoa_luc, sao_luu) "
       "values ('%s', %s, '%s', '%s', 'school_admin', now() + interval '30 days', "
       "'{\"full_name\": null, \"roster\": [{\"full_name\": \"%s\"}]}'::jsonb); " % (ORG1, MS % U["s1"], U["s1"], U["a1"], TEN))


def _goi(pg, actor, pre, ham):  # noqa: F811
    rc, out, err = _as(pg, actor, pre + "set local session_replication_role = origin; ", "select %s::text;" % ham)
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


@pytest.mark.parametrize("actor,them,ham,lay", [
    ("a1", KHIEU_NAI, "public.ds_khieu_nai('%s')" % TD, lambda d: d[0]["ten"]),
    ("p1", "", "public.con_cua_toi()", lambda d: d[0]["ten"]),
    ("p1", "", "public.con_co_the_xoa()", lambda d: d[0]["ten"]),
    ("a1", THI, "public.bang_diem_thu_thach('%s')" % THU_THACH,
     lambda d: [x["full_name"] for x in d if x["student_code"] == "S001"][0]),
    ("a1", XOA, "public.ds_yeu_cau_xoa('%s')" % ORG1, lambda d: d[0]["ten"]),
], ids=["khieu_nai", "phu_huynh", "phu_huynh_xoa", "bang_diem", "yeu_cau_xoa"])
def test_ten_trong_danh_sach_truong_khong_bi_trong(pg, actor, them, ham, lay):  # noqa: F811
    kq = _goi(pg, actor, KHONG_TEN + them, ham)
    assert kq["ok"], kq
    assert lay(kq["data"]) == TEN


def test_ho_so_co_ten_thi_uu_tien_ho_so(pg):  # noqa: F811
    sua = KHONG_TEN + "update public.profile set full_name = 'Tên Trong Hồ Sơ' where user_id = '%s'; " % U["s1"]
    assert _goi(pg, "p1", sua, "public.con_cua_toi()")["data"][0]["ten"] == "Tên Trong Hồ Sơ"


GV = ("set local session_replication_role = replica; "
      "update public.profile set full_name = '' where user_id = '%s'; " % U["c1"])


def _ten_gv(pg, pre):  # noqa: F811
    kq = _goi(pg, "a1", pre, "public.ten_nhan_su('%s')" % ORG1)
    assert kq["ok"], kq
    return {x["user_id"]: x["ten"] for x in kq["data"]}


def test_giao_vien_chua_co_ten_thi_hien_email(pg):  # noqa: F811
    ten = _ten_gv(pg, GV)
    assert ten[U["c1"]] == "c1@t.test"
    assert U["s1"] not in ten and U["a2"] not in ten            # chỉ nhân sự của đúng trường


def test_giao_vien_co_ten_thi_hien_ten(pg):  # noqa: F811
    sua = GV + "update public.profile set full_name = 'Cô Mô Phỏng' where user_id = '%s'; " % U["c1"]
    assert _ten_gv(pg, sua)[U["c1"]] == "Cô Mô Phỏng"


@pytest.mark.parametrize("actor,org", [("a2", ORG1), ("a1", ORG2), ("c1", ORG1), ("s1", ORG1), ("p1", ORG1)])
def test_chi_quan_tri_dung_truong_doc_duoc(pg, actor, org):  # noqa: F811
    kq = _goi(pg, actor, "", "public.ten_nhan_su('%s')" % org)
    assert not kq["ok"] and kq["errors"][0]["code"] == "khong_du_quyen"
