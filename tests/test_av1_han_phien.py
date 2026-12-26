# -*- coding: utf-8 -*-
"""AV1 (ASVS 7.3.1, 7.3.2): phiên quá tuổi tối đa hoặc bỏ không quá lâu bị xoá ở dịch vụ đăng nhập.

Hai điều phải giữ: phiên còn được dùng trong 7 ngày thì không bao giờ bị xoá; lúc migration mới chạy, không phiên nào
đang sống bị kết thúc chỉ vì đã cũ (tuổi tối đa tính từ ngày chạy migration cho các phiên có trước đó).
"""
import os

from test_w2_rls import NEON, pg  # noqa: F401
from test_w3_rls import du_lieu_w3  # noqa: F401

TEP = os.path.join(NEON, "migrations", "20261229100000_av1_han_phien.sql")
# tuổi (ngày), lần cập nhật cuối cách đây (ngày), hạn của dịch vụ tính từ bây giờ (ngày), tên
CHEN = ('insert into neon_auth.session ("userId", "createdAt", "updatedAt", "expiresAt", "userAgent") '
        'select id, now() - interval \'%d days\', now() - interval \'%d days\', now() + interval \'%d days\', \'%s\' '
        'from neon_auth."user" limit 1; ')
CON = 'select "userAgent" from neon_auth.session where "userAgent" like \'av1-%\' order by 1; rollback;'
GOI = "set local role service_role; select public.av1_don_phien(30, 7) >= 0; reset role; "


def _chay(pg, sql):  # noqa: F811
    rc, out, err = pg.psql("begin; " + sql + GOI + CON)
    assert rc == 0, err
    return [d for d in out.splitlines() if d.startswith("av1-")]


def test_moi_chay_migration_thi_khong_phien_song_nao_bi_ket_thuc(pg):  # noqa: F811
    with open(TEP, encoding="utf-8") as f:
        tep = f.read()
    sql = CHEN % (90, 0, 7, "av1-cu-dang-dung") + CHEN % (40, 6, 1, "av1-cu-it-dung") + tep + "\n"
    assert _chay(pg, sql) == ["av1-cu-dang-dung", "av1-cu-it-dung"]


def test_bo_khong_qua_7_ngay_va_con_dung(pg):  # noqa: F811
    sql = (CHEN % (10, 8, -1, "av1-bo") + CHEN % (10, 6, 1, "av1-con")
           # dịch vụ vừa gia hạn mà cột cập nhật còn cũ: vẫn là đang dùng
           + CHEN % (10, 9, 5, "av1-vua-gia-han"))
    assert _chay(pg, sql) == ["av1-con", "av1-vua-gia-han"]


def test_qua_tuoi_toi_da_sau_khi_da_co_moc(pg):  # noqa: F811
    """Đặt mốc lùi 100 ngày (như đã chạy migration từ lâu): phiên 31 ngày tuổi bị xoá dù vẫn đang dùng."""
    with open(TEP, encoding="utf-8") as f:
        tep = f.read()
    assert "v_moc timestamptz := now();" in tep
    sql = tep.replace("v_moc timestamptz := now();", "v_moc timestamptz := now() - interval '100 days';") + "\n"
    sql += CHEN % (31, 0, 7, "av1-gia") + CHEN % (29, 0, 7, "av1-chua")
    assert _chay(pg, sql) == ["av1-chua"]


def test_nguoi_dung_thuong_khong_goi_duoc(pg):  # noqa: F811
    for vai in ("authenticated", "anonymous"):
        rc, _, err = pg.psql("begin; set local role %s; select public.av1_don_phien(30, 7); rollback;" % vai)
        assert rc != 0 and "permission denied" in err, vai


def test_tham_so_khong_duong_bi_tu_choi(pg):  # noqa: F811
    for a, b in ((0, 7), (30, 0), (-1, 7)):
        rc, _, err = pg.psql("select public.av1_don_phien(%d, %d);" % (a, b))
        assert rc != 0 and "av1_han_phien" in err
