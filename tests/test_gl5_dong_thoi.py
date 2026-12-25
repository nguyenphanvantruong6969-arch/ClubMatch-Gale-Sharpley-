# -*- coding: utf-8 -*-
"""GL5: hai người thao tác cùng lúc, hai kết nối Postgres thật. Dữ liệu được COMMIT vào CSDL tạm của riêng module này.

Mỗi tình huống: giao dịch A làm việc rồi GIỮ (pg_sleep) chưa commit, giao dịch B bắt đầu trong lúc đó. Fixture W3: học kỳ `TD`
(DEMAND_REVIEW) để xếp, học kỳ `TO` (OPEN) để đăng ký. Dữ liệu MÔ PHỎNG.
"""
import json
import threading
import time

import pytest

from test_c1_phan_bo import CU, HAT, HASH, _dong, _rows
from test_w2_rls import U, pg  # noqa: F401
from test_w3_l4 import _ngay
from test_w3_rls import G, du_lieu_w3  # noqa: F401

LUU = "public.luu_dang_ky('%s', '%s'::jsonb, %s)"
CHUYEN = "public.chuyen_giai_doan('%s', '%s')"


def _tx(vai, goi, ngu=0):
    """Một giao dịch commit thật: `vai` là tên người dùng hoặc service_role."""
    if vai == "service_role":
        pre = "set local role service_role;"
    else:
        pre = ("set local role authenticated; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
               "end $x$;" % U[vai])
    return "begin; %s select (%s)::text; %s commit;" % (pre, goi, "select pg_sleep(%s);" % ngu if ngu else "")


def _song_song(pg, a, b, tre=0.7):  # noqa: F811
    ket = {}

    def chay(k, sql, doi):
        time.sleep(doi)
        ket[k] = pg.psql(sql)

    luong = [threading.Thread(target=chay, args=("a", a, 0)), threading.Thread(target=chay, args=("b", b, tre))]
    [t.start() for t in luong]
    [t.join(60) for t in luong]
    for k in ("a", "b"):
        assert ket[k][0] == 0, ket[k][2]                         # không lỗi, không bế tắc (40P01)
    return [json.loads(ket[k][1].splitlines()[0]) for k in ("a", "b")]


def _sql(pg, cau):  # noqa: F811
    rc, out, err = pg.psql(cau)
    assert rc == 0, err
    return out.splitlines()


def _ma(kq):
    return None if kq["ok"] else kq["errors"][0]["code"]


XEP = "public.ghi_lan_xep('%s', '%s', (select seed from public.term_lottery where term_id = '%s'), '%s', '%s', %s)"


def _xep():
    return XEP % (G["TD"], U["a1"], G["TD"], HASH, HASH, _rows(_dong("s1"), _dong("s2", club="FD", rank=None)))


@pytest.fixture(autouse=True)
def san_sach(pg):  # noqa: F811
    """Mỗi tình huống bắt đầu từ cùng một trạng thái (xoá thẳng, không qua trigger)."""
    _sql(pg, "set session_replication_role = replica; "
             "delete from public.allocation_result; delete from public.allocation_run; delete from public.term_lottery; "
             "delete from public.preference where registration_id in (select id from public.registration where "
             "membership_id = (select id from public.membership where user_id = '%(s5)s' and role = 'student')); "
             "delete from public.registration where membership_id = (select id from public.membership "
             "where user_id = '%(s5)s' and role = 'student'); "
             "update public.term set phase = 'DEMAND_REVIEW', allocation_done_at = null, "
             "phase_changed_at = now() - interval '3 days' where id = '%(TD)s'; "
             "update public.term set phase = 'OPEN', phase_changed_at = now() - interval '6 days' where id = '%(TO)s';"
             % {"s5": U["s5"], "TD": G["TD"], "TO": G["TO"]})


def _mot_lan(pg):  # noqa: F811
    _sql(pg, "begin; set local role service_role; select %s; select %s; commit;" % (HAT % (G["TD"], U["a1"]), _xep()))


def _trang_thai(pg):  # noqa: F811
    return _sql(pg, "select count(*), count(chosen_at) from public.allocation_run; "
                    "select phase, allocation_done_at is null from public.term where id = '%s';" % G["TD"])


# ------------------------------------------------------------------ hai quản trị xếp / công bố
def test_hai_nguoi_khoa_hat_giong_lan_dau_cung_mot_so(pg):  # noqa: F811
    goi = HAT % (G["TD"], U["a1"])
    a, b = _song_song(pg, _tx("service_role", goi, 2), _tx("service_role", goi))
    assert a["ok"] and b["ok"] and a["data"]["seed"] == b["data"]["seed"]
    assert _sql(pg, "select count(*) from public.term_lottery;") == ["1"]


def test_hai_nguoi_xep_cung_luc(pg):  # noqa: F811
    _sql(pg, "begin; set local role service_role; select %s; commit;" % (HAT % (G["TD"], U["a1"])))
    a, b = _song_song(pg, _tx("service_role", _xep(), 2), _tx("service_role", _xep()))
    assert a["ok"] and b["ok"], (a, b)
    assert _trang_thai(pg) == ["2|0", "DEMAND_REVIEW|t"]


def test_chon_truoc_xep_moi_sau_thi_phai_chon_lai(pg):  # noqa: F811
    _mot_lan(pg)
    a, b = _song_song(pg, _tx("a1", "public.chon_lan_xep(%s)" % CU, 2), _tx("service_role", _xep()))
    assert a["ok"] and b["ok"], (a, b)
    assert _trang_thai(pg) == ["2|0", "DEMAND_REVIEW|t"]


def test_xep_moi_truoc_chon_lan_cu_sau_bi_tu_choi(pg):  # noqa: F811
    _mot_lan(pg)
    run = _sql(pg, "select id from public.allocation_run;")[0]
    a, b = _song_song(pg, _tx("service_role", _xep(), 2), _tx("a1", "public.chon_lan_xep('%s')" % run))
    assert a["ok"] and _ma(b) == "khong_phai_lan_moi_nhat", (a, b)
    assert _trang_thai(pg) == ["2|0", "DEMAND_REVIEW|t"]


def _san_cong_bo(pg):  # noqa: F811
    _mot_lan(pg)
    _sql(pg, "update public.allocation_run set chosen_at = now(); "
             "update public.term set phase = 'ALLOCATED', allocation_done_at = now() where id = '%s';" % G["TD"])


def test_cong_bo_truoc_xep_sau_bi_tu_choi(pg):  # noqa: F811
    _san_cong_bo(pg)
    a, b = _song_song(pg, _tx("a1", CHUYEN % (G["TD"], "PUBLISHED"), 2), _tx("service_role", _xep()))
    assert a["ok"] and _ma(b) == "sai_giai_doan_xep", (a, b)
    assert _trang_thai(pg) == ["1|1", "PUBLISHED|f"]


def test_xep_truoc_cong_bo_sau_bi_tu_choi(pg):  # noqa: F811
    _san_cong_bo(pg)
    a, b = _song_song(pg, _tx("service_role", _xep(), 2), _tx("a1", CHUYEN % (G["TD"], "PUBLISHED")))
    assert a["ok"] and _ma(b) == "chua_co_lan_xep", (a, b)
    assert _trang_thai(pg) == ["2|0", "ALLOCATED|t"]


def test_hai_nguoi_cong_bo_cung_luc_chi_mot_lan(pg):  # noqa: F811
    _san_cong_bo(pg)
    goi = CHUYEN % (G["TD"], "PUBLISHED")
    a, b = _song_song(pg, _tx("a1", goi, 2), _tx("a1", goi))
    assert a["ok"] and _ma(b) == "chuyen_khong_hop_le", (a, b)


# ------------------------------------------------------------------ học sinh nộp phiếu
def _luu(clb, nop=True):
    return LUU % (G["TO"], json.dumps(_ngay([clb], ["F2"])), "true" if nop else "false")


def _phieu(pg):  # noqa: F811
    return _sql(pg, "select r.status, c.name from public.registration r join public.membership m on m.id = r.membership_id "
                    "join public.preference p on p.registration_id = r.id and p.day_id = '%s' join public.club c on c.id = p.club_id "
                    "where m.user_id = '%s' and r.term_id = '%s' order by p.rank;" % (G["d1"], U["s5"], G["TO"]))


def test_nop_truoc_dong_cong_sau_phieu_duoc_tinh(pg):  # noqa: F811
    a, b = _song_song(pg, _tx("s5", _luu("L1"), 2), _tx("a1", CHUYEN % (G["TO"], "CLOSED")))
    assert a["ok"] and b["ok"], (a, b)
    assert _phieu(pg) == ["submitted|L1"]


def test_dong_cong_truoc_nop_dang_cho_thi_bi_tu_choi(pg):  # noqa: F811
    a, b = _song_song(pg, _tx("a1", CHUYEN % (G["TO"], "CLOSED"), 2), _tx("s5", _luu("L1")))
    assert a["ok"] and _ma(b) == "chua_mo_dang_ky", (a, b)
    assert _phieu(pg) == []


def test_dong_cong_truoc_sua_phieu_da_nop_bi_tu_choi(pg):  # noqa: F811
    _sql(pg, _tx("s5", _luu("L1")))
    a, b = _song_song(pg, _tx("a1", CHUYEN % (G["TO"], "CLOSED"), 2), _tx("s5", _luu("L2")))
    assert a["ok"] and _ma(b) == "chua_mo_dang_ky", (a, b)
    assert _phieu(pg) == ["submitted|L1"]


@pytest.mark.parametrize("da_co", [False, True], ids=["lan_dau", "da_co_phieu"])
def test_mot_em_luu_tu_hai_may_cung_luc(pg, da_co):  # noqa: F811
    """Không trộn nguyện vọng của hai lần lưu: lần lưu sau cùng thắng trọn vẹn."""
    if da_co:
        _sql(pg, _tx("s5", _luu("F1")))
    a, b = _song_song(pg, _tx("s5", _luu("L1"), 2), _tx("s5", _luu("L2")))
    assert a["ok"] and b["ok"], (a, b)
    assert _phieu(pg) == ["submitted|L2"]
