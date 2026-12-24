# -*- coding: utf-8 -*-
"""DT2: người vào trường có hồ sơ tên (profile) lấy từ tài khoản đăng nhập. Fixture W2: n1 có tài khoản nhưng chưa có profile."""
import os

import pytest

from test_w2_rls import NEON, ORG1, U, pg  # noqa: F401

TEP = os.path.join(NEON, "migrations", "20261225100000_dt2_ho_so_ten.sql")
N1 = U["n1"]
TEN = "select 'T=' || coalesce((select full_name from public.profile where user_id = '%s'), '(khong)');" % N1


def _vao(vai, truoc="", email="n1@truong.test", sau=""):
    return ("begin; update neon_auth.\"user\" set name = 'Cô Tên Thật', email = '%s' where id = '%s'; %s "
            "insert into public.membership (org_id, user_id, role, status, student_code) values ('%s', '%s', '%s', 'pending', %s); %s %s rollback;"
            % (email, N1, truoc, ORG1, N1, vai, "'S900'" if vai == "student" else "null", sau, TEN))


def _ten(pg, script):  # noqa: F811
    rc, out, err = pg.psql(script, migration=True)
    assert rc == 0, err
    return out.splitlines()[-1][2:]


@pytest.mark.parametrize("vai", ["club_staff", "homeroom", "school_admin", "student"])
def test_vao_truong_thi_co_ten(pg, vai):  # noqa: F811
    assert _ten(pg, _vao(vai)) == "Cô Tên Thật"


def test_khong_ghi_de_ho_so_da_co(pg):  # noqa: F811
    assert _ten(pg, _vao("club_staff", "insert into public.profile (user_id, full_name) values ('%s', 'Tên Tự Đặt');" % N1)) == "Tên Tự Đặt"


def test_hoc_sinh_trong_danh_sach_dung_ten_danh_sach(pg):  # noqa: F811
    r = "insert into public.roster_entry (org_id, email, full_name, class_name, student_code) values ('%s', 'n1@truong.test', 'Tên Danh Sách', '10A1', 'S900');" % ORG1
    assert _ten(pg, _vao("student", r, email="N1@truong.test")) == "(khong)"


def test_tai_khoan_vao_bang_ma_khong_tao(pg):  # noqa: F811
    assert _ten(pg, _vao("student", email="abc@ma.clubmatch.invalid")) == "(khong)"


def test_lap_nguoi_cu_va_chay_lai_khong_doi(pg):  # noqa: F811
    mig = open(TEP, encoding="utf-8").read()
    xoa = "delete from public.profile where user_id = '%s';" % N1
    assert _ten(pg, _vao("club_staff", sau=xoa + mig + mig)) == "Cô Tên Thật"
