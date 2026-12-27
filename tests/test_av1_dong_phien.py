# -*- coding: utf-8 -*-
"""AV1 (ASVS 7.4.2): người không còn là thành viên đang hoạt động ở đâu thì mọi phiên đăng nhập kết thúc.

Kiểm lúc giao dịch chốt (trigger hoãn), nên đổi vai bằng xoá rồi thêm trong một giao dịch không đăng xuất ai.
`set constraints all immediate` cho trigger chạy ngay trong giao dịch thử (rồi rollback).
"""
from test_w2_rls import pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401

DUNG = ("insert into neon_auth.\"user\" (id, name, email) values "
        "('11111111-1111-4111-8111-1111111111a1', 'A', 'av1-roi@t.test'); "
        "insert into public.organization (id, name, slug) values "
        "('22222222-2222-4222-8222-2222222222a1', 'T1', 'av1-t1'), ('22222222-2222-4222-8222-2222222222a2', 'T2', 'av1-t2'); "
        "insert into neon_auth.session (\"userId\") values ('11111111-1111-4111-8111-1111111111a1'); ")
TV = ("insert into public.membership (org_id, user_id, role, status, joined_at) values "
      "('22222222-2222-4222-8222-2222222222%s', '11111111-1111-4111-8111-1111111111a1', '%s', '%s', now()); ")
NGUOI = "user_id = '11111111-1111-4111-8111-1111111111a1'"
DEM = ("set constraints all immediate; select 'phien=' || count(*) from neon_auth.session "
       "where \"userId\" = '11111111-1111-4111-8111-1111111111a1'; rollback;")
ROI = "update public.membership set status = 'left' where %s and org_id::text like '%%a1'; " % NGUOI


def _phien(pg, sql):  # noqa: F811
    rc, out, err = pg.psql("begin; " + DUNG + sql + DEM)
    assert rc == 0, err
    return [d for d in out.splitlines() if d.startswith("phien=")][-1]


def test_roi_truong_duy_nhat_thi_het_phien(pg):  # noqa: F811
    assert _phien(pg, TV % ("a1", "club_staff", "active") + ROI) == "phien=0"


def test_xoa_dong_thanh_vien_cuoi_cung_cung_het_phien(pg):  # noqa: F811
    assert _phien(pg, TV % ("a1", "club_staff", "active") + "delete from public.membership where %s; " % NGUOI) == "phien=0"


def test_con_truong_khac_thi_giu_phien(pg):  # noqa: F811
    assert _phien(pg, TV % ("a1", "club_staff", "active") + TV % ("a2", "homeroom", "active") + ROI) == "phien=1"


def test_doi_vai_trong_mot_giao_dich_thi_giu_phien(pg):  # noqa: F811
    sql = TV % ("a1", "club_staff", "active") + "delete from public.membership where %s; " % NGUOI + TV % ("a1", "homeroom", "active")
    assert _phien(pg, sql) == "phien=1"


def test_don_xin_vao_bi_tu_choi_khong_dang_xuat(pg):  # noqa: F811
    assert _phien(pg, TV % ("a1", "student", "pending") + ROI) == "phien=1"


def test_quan_tri_nen_tang_giu_phien(pg):  # noqa: F811
    sql = ("insert into public.platform_admin (user_id) values ('11111111-1111-4111-8111-1111111111a1'); "
           + TV % ("a1", "school_admin", "active") + TV % ("a2", "school_admin", "active")
           + "update public.membership set status = 'left' where %s; " % NGUOI)
    assert _phien(pg, sql) == "phien=1"


def test_chi_viec_roi_moi_dong_phien(pg):  # noqa: F811
    """Đường của ứng dụng không chuyển active về pending; nếu có ai sửa thẳng như vậy thì đó chưa phải rời trường."""
    sql = TV % ("a1", "club_staff", "active") + "update public.membership set status = 'pending' where %s; " % NGUOI
    assert _phien(pg, sql) == "phien=1"


def test_xoa_phien_hong_van_roi_truong_duoc(pg):  # noqa: F811
    """Xoá phiên mà lỗi (vd. Neon Auth đổi bảng) thì chỉ cảnh báo: người đó vẫn rời trường, phiên còn nguyên."""
    hong = ("create function pg_temp.hong() returns trigger language plpgsql as "
            "$$ begin raise exception 'thu_xoa_phien_hong'; end $$; "
            "create trigger thu_hong before delete on neon_auth.session for each row execute function pg_temp.hong(); ")
    sql = ("begin; " + DUNG + TV % ("a1", "club_staff", "active") + hong + ROI
           + "set constraints all immediate; select 'tt=' || status from public.membership where %s; " % NGUOI
           + "select 'phien=' || count(*) from neon_auth.session where \"userId\" = '11111111-1111-4111-8111-1111111111a1'; rollback;")
    rc, out, err = pg.psql(sql)
    assert rc == 0, err
    dong = out.splitlines()
    assert "tt=left" in dong and "phien=1" in dong
    assert "thu_xoa_phien_hong" in err
