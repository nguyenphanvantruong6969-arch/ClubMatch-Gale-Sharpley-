# -*- coding: utf-8 -*-
"""BS2 L3: ghi_vong_2 / vong2_dau_vao / cong_bo_vong_2 / vong2_ket_qua_cua_toi (phía SQL của xếp vòng 2).

Fixture như test_bs2_hoc_sinh: s1 có chỗ ở LD (vòng 1), s2 chưa có chỗ; thêm LE. s2 nộp [LD, LE] rồi admin đóng cửa.
"""
import json

import pytest

from test_bs2_hoc_sinh import LE, LE_SQL  # noqa: F401
from test_bs2_vong_2 import _chay as _chay  # noqa: F401
from test_bs2_vong_2 import HASH, _chay, _dv, _vong1  # noqa: F401
from test_c1_phan_bo import BAT_CHI_DOC, MS, _dong, _ma, _rows  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

G["LE"] = LE
TD = G["TD"]


def _ar(user, stmt):
    """Câu SQL chạy với vai authenticated + uid của `user`, rồi trả lại quyền chủ."""
    return ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); perform %s; end $$; reset role; "
            % (U[user], stmt))


DANH_SACH = "public.gui_nguyen_vong_vong2('%s', '%s', array['%s', '%s']::uuid[])" % (TD, G["dD"], G["LD"], LE)


def _san(nop=True, dong=True):
    pre = _vong1() + LE_SQL + _ar("a1", "public.mo_vong_2('%s')" % TD)
    if nop:
        pre += _ar("s2", DANH_SACH)
    if dong:
        pre += _ar("a1", "public.dong_vong_2('%s')" % TD)
    return pre


def _dong2(club="LE", rank=2, lottery=7, hs="s2"):
    return _dong(hs, club=club, rank=rank, lottery=lottery)


SEED = "(select seed from public.term_lottery where term_id = '%s')" % TD
DVT = "(public.vong2_dau_vao('%s', '%s') -> 'data' ->> 'dau_van_tay')" % (TD, U["a1"])


def _ghi(rows, seed=SEED, dvt=DVT, user="a1"):
    return "select public.ghi_vong_2('%s', '%s', %s, '%s', '%s', %s, %s)::text;" % (TD, U[user], seed, "2" * 64, HASH, rows, dvt)


GHI_OK = _ghi(_rows(_dong2()))


def _sv(pg, pre, *cau):  # noqa: F811
    out = _dv(pg, pre, " ".join(cau))
    return [json.loads(x) if x[:1] in "{[" else x for x in out]


def test_dau_vao_day_du(pg):  # noqa: F811
    kq = _sv(pg, _san(), "select public.vong2_dau_vao('%s', '%s')::text;" % (TD, U["a1"]))[0]
    d = kq["data"]
    assert kq["ok"] and len(d["du_dieu_kien"]) == 1 and len(d["nguyen_vong"]) == 2 and len(d["so_boc_tham"]) == 2
    assert {c["club_id"] for c in d["chi_tieu"]} == {G["LD"], LE} and {c["con_lai"] for c in d["chi_tieu"]} == {4, 3}
    assert [x["rank"] for x in d["nguyen_vong"]] == [1, 2] and len(d["dau_van_tay"]) == 64


def test_dau_vao_chi_khi_da_dong(pg):  # noqa: F811
    assert _ma(_sv(pg, _san(dong=False), "select public.vong2_dau_vao('%s', '%s')::text;" % (TD, U["a1"]))[0]) == "vong_2_chua_dong"


def test_ghi_vong_2_tao_dong_run_moi(pg):  # noqa: F811
    kq, so_run, vong, gan = _sv(pg, _san(), GHI_OK, "select count(*) from public.allocation_run;",
                                 "select string_agg(vong::text, ',' order by vong) from public.allocation_run;",
                                 "select count(*) from public.allocation_run r where r.vong = 2 and r.base_run_id = (select id from public.allocation_run where vong = 1) and r.chosen_at is null;")
    assert kq["ok"] and kq["data"]["stats"]["da_xep"] == 1 and so_run == "2" and vong == "1,2" and gan == "1"


def test_ghi_lai_nhieu_lan_chi_them_dong(pg):  # noqa: F811
    a, b, n = _sv(pg, _san(), GHI_OK, GHI_OK, "select count(*) from public.allocation_run where vong = 2;")
    assert a["ok"] and b["ok"] and n == "2"


def test_ghi_khong_dong_toi_lich_su_vong_1(pg):  # noqa: F811
    bam = "select md5(string_agg(r::text, '|' order by r.id::text)) from public.allocation_run r where r.vong = 1;"
    kq = _sv(pg, _san(), bam, GHI_OK, bam, "select count(*) from public.allocation_result k join public.allocation_run r on r.id = k.run_id where r.vong = 1;")
    assert kq[0] == kq[2] and kq[3] == "2"


@pytest.mark.parametrize("ten,rows,ma", [
    ("clb_ngoai_danh_sach", _rows(_dong2(club="FD", rank=None)), "du_lieu_sai"),       # CLB tự do không nằm trong danh sách
    ("sai_hang", _rows(_dong2(rank=1)), "du_lieu_sai"),
    ("co_clb_khong_hang", _rows(_dong2(rank=None)), "du_lieu_sai"),
    ("sai_so_boc_tham", _rows(_dong2(lottery=8)), "vong_2_stb_lech"),
    ("them_em_khong_du_dieu_kien", _rows(_dong2(), _dong2(club="LD", rank=1, hs="s1")), "du_lieu_sai"),
    ("thieu_dong", "'[]'::jsonb", "du_lieu_sai"),
])
def test_ghi_tu_choi(pg, ten, rows, ma):  # noqa: F811
    assert _ma(_sv(pg, _san(), _ghi(rows))[0]) == ma


def test_ghi_khong_xep_duoc_van_ghi_chua_xep(pg):  # noqa: F811
    kq = _sv(pg, _san(), _ghi(_rows(_dong2(club=None, rank=None))))[0]
    assert kq["ok"] and kq["data"]["stats"]["chua_xep"] == 1 and kq["data"]["stats"]["da_xep"] == 0


def test_ghi_sai_hat_giong_va_dau_van_tay(pg):  # noqa: F811
    assert _ma(_sv(pg, _san(), _ghi(_rows(_dong2()), seed="12345"))[0]) == "hat_giong_da_khoa"
    assert _ma(_sv(pg, _san(), _ghi(_rows(_dong2()), dvt="'%s'" % ("0" * 64)))[0]) == "du_lieu_da_doi"


def test_ghi_tu_choi_khi_du_lieu_doi_giua_chung(pg):  # noqa: F811
    # dấu vân tay lấy TRƯỚC, sức chứa đổi, rồi mới ghi
    cau = ("do $x$ declare d text := %s; begin update public.club set capacity = capacity + 1 where id = '%s'; "
           "create temporary table pg_temp.kq as select %s as v; end $x$; select v from pg_temp.kq;"
           % (DVT, LE, _ghi(_rows(_dong2()), dvt="d").rstrip(";").replace("select ", "", 1)))
    assert _ma(_sv(pg, _san(), cau)[0]) == "du_lieu_da_doi"


def test_ghi_chi_service_role(pg):  # noqa: F811
    for actor in ("anon", "a1", "s2"):
        rc, _, _ = pg.as_actor(actor, GHI_OK)
        assert rc != 0


def test_ghi_khi_chua_dong_hoac_chi_doc(pg):  # noqa: F811
    assert _ma(_sv(pg, _san(dong=False), GHI_OK)[0]) == "vong_2_chua_dong"
    assert _ma(_sv(pg, _san() + BAT_CHI_DOC, GHI_OK)[0]) == "che_do_chi_doc"


CONG_BO = "select public.cong_bo_vong_2((select id from public.allocation_run where vong = 2 order by created_at desc limit 1))::text;"


def _ghi_roi(pre=None):
    return (pre or _san()) + "set local role service_role; do $x$ begin perform (%s); end $x$; reset role; " % GHI_OK.replace("select ", "", 1).rstrip(";").replace("::text", "")


def test_cong_bo_ghi_cho_moi_va_khong_dung_vong_1(pg):  # noqa: F811
    pre = _ghi_roi()
    rc, out, err = _as(pg, "a1", pre, CONG_BO + "reset role; select ly_do || ':' || club_id::text || ':' || rank from public.placement_change; "
                       "select trang_thai || ':' || (run_id is not null)::text from public.round2_window; "
                       "select count(*) from public.allocation_run where chosen_at is not null;")
    assert rc == 0, err
    dong = out.splitlines()
    kq = json.loads(dong[0])
    assert kq["ok"] and kq["data"]["da_xep"] == 1, dong
    assert dong[1] == "vong_2:%s:2" % LE and dong[2] == "cong_bo:true" and dong[3] == "1"


def test_cong_bo_hoc_sinh_thay_ket_qua_cua_minh(pg):  # noqa: F811
    pre = _ghi_roi()
    cb = "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); perform (%s); end $$; reset role; " % (U["a1"], CONG_BO.replace("select ", "", 1).rstrip(";").replace("::text", ""))
    kq = "select public.vong2_ket_qua_cua_toi('%s')::text;" % TD
    s2 = _chay(pg, "s2", pre + cb, kq)[0]
    assert s2["ok"] and len(s2["data"]) == 1 and s2["data"][0]["club_id"] == LE and s2["data"][0]["rank"] == 2
    assert _chay(pg, "s1", pre + cb, kq)[0]["data"] == []
    assert _chay(pg, "s2", pre, kq)[0]["data"] == []        # chưa công bố thì chưa thấy


def test_cong_bo_chi_admin(pg):  # noqa: F811
    pre = _ghi_roi()
    for actor in ("s2", "c1", "a2"):
        assert _ma(_chay(pg, actor, pre, CONG_BO)[0]) == "khong_du_quyen"


def test_cong_bo_hai_lan(pg):  # noqa: F811
    a, b = _chay(pg, "a1", _ghi_roi(), CONG_BO, CONG_BO)
    assert a["ok"] and _ma(b) == "vong_2_da_cong_bo"


def test_cong_bo_tu_choi_khi_du_lieu_doi(pg):  # noqa: F811
    doi = "update public.club set capacity = capacity + 1 where id = '%s'; " % LE
    assert _ma(_chay(pg, "a1", _ghi_roi() + doi, CONG_BO)[0]) == "du_lieu_da_doi"


def test_cong_bo_chi_lan_moi_nhat(pg):  # noqa: F811
    cu = "(select id from public.allocation_run where vong = 2 order by created_at limit 1)"
    pre = _ghi_roi(_ghi_roi())
    assert _ma(_chay(pg, "a1", pre, "select public.cong_bo_vong_2(%s)::text;" % cu)[0]) == "khong_phai_lan_moi_nhat"


def test_cong_bo_run_vong_1_khong_dung_duoc(pg):  # noqa: F811
    r1 = "select public.cong_bo_vong_2((select id from public.allocation_run where vong = 1))::text;"
    assert _ma(_chay(pg, "a1", _ghi_roi(), r1)[0]) == "khong_du_quyen"


def test_sau_cong_bo_c6_thay_cho_moi(pg):  # noqa: F811
    pre = _ghi_roi()
    cb = _ar("a1", CONG_BO.replace("select ", "", 1).rstrip(";").replace("::text", ""))
    out = _dv(pg, pre + cb, "select count(*) from app.cho_hien_tai('%s') where club_id = '%s'; select count(*) from app.vong2_du_dieu_kien('%s');" % (TD, LE, TD))
    assert out == ["1", "0"]


def test_tong_quan_admin(pg):  # noqa: F811
    kq = _chay(pg, "a1", _san(), "select public.vong2_tong_quan('%s')::text;" % TD)[0]
    d = kq["data"]
    assert kq["ok"] and d["hoc_sinh"] == 1 and d["da_nop"] == 1 and d["cua"]["trang_thai"] == "dong"
    assert {(c["name"], c["con_lai"]) for c in d["clb"]} == {("LD", 4), ("LE", 3)}


@pytest.mark.parametrize("actor", ["s2", "c1", "a2", "o1"])
def test_tong_quan_chi_admin(pg, actor):  # noqa: F811
    assert _ma(_chay(pg, actor, _san(), "select public.vong2_tong_quan('%s')::text;" % TD)[0]) == "khong_du_quyen"
