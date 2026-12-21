# -*- coding: utf-8 -*-
"""NF1: nhà trường đổi chỗ một em bằng tay sau công bố (lý do bắt buộc, gắn đơn C4 tuỳ chọn).

Fixture C1: học kỳ TD (O1), buổi dD, lần xếp đã chọn: s1 vào LD (LIMITED, sức chứa 5), s2 vào FD (FREE).
Mỗi lần thử nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import json

from test_c1_phan_bo import BAT_CHI_DOC, MOI, MS, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD, LD, FD, LC, DD = G["TD"], G["LD"], G["FD"], G["LC"], G["dD"]
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
PHA = "update public.term set phase = '%s' where id = '%s'; "
LY_DO = "Em có lịch học bù trùng buổi này, nhà trường đồng ý chuyển."


def _san(pg, pha="PUBLISHED", them=""):  # noqa: F811
    return _lan(pg) + CHON + (PHA % (pha, TD)) + them


def _doi(hs, club, ly_do=LY_DO, appeal="null", vuot="false", day=DD):
    club_sql = "null" if club is None else "'%s'" % club
    return ("select public.doi_cho_tay('%s', %s, '%s', %s, '%s', %s, %s)::text; "
            % (TD, MS % U[hs], day, club_sql, ly_do.replace("'", "''"), appeal, vuot))


def _cho_cua(hs):
    return ("select coalesce(h.club_id::text, '-') from app.cho_hien_tai('%s') h where h.membership_id = %s and h.day_id = '%s'; "
            % (TD, MS % U[hs], DD))


def _chay(pg, actor, pre, body):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, body)
    assert rc == 0, err
    return out.splitlines()


def _j(s):
    return json.loads(s)


DEM_DOI = "select count(*) from public.placement_change where ly_do = 'admin_doi'; "


def test_admin_doi_cho_ghi_du_va_bao_em(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg), _doi("s1", FD) + "reset role; " + _cho_cua("s1") +
                "select ly_do || '|' || vuot_suc_chua || '|' || (actor_id = '%s') from public.manual_move; " % U["a1"] +
                "select count(*) from public.audit_log where action = 'doi_cho_tay'; " +
                "select payload::text from public.notification where kind = 'doi_cho_tay' and user_id = '%s'; " % U["s1"])
    kq = _j(out[0])
    assert kq["ok"] and kq["data"]["club_cu"] == LD and kq["data"]["club_moi"] == FD
    assert out[1] == FD
    assert out[2] == LY_DO + "|false|true"
    assert out[3] == "1"
    tb = _j(out[4])
    assert tb["club_name"] == "FD" and "ly_do" not in tb and LY_DO not in out[4]


def test_bo_cho_khi_club_null(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg), _doi("s1", None) + "reset role; " + _cho_cua("s1"))
    assert _j(out[0])["ok"] and out[1] == "-"


def test_ly_do_ngan_khong_ghi_gi(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg), _doi("s1", FD, ly_do="ngắn") + "reset role; " + DEM_DOI)
    assert _ma(_j(out[0])) == "ly_do_ngan" and out[1] == "0"


def test_nguoi_khong_phai_admin_bi_chan(pg):  # noqa: F811
    for actor in ("s1", "c1", "a2", "p1"):
        out = _chay(pg, actor, _san(pg), _doi("s1", FD) + "reset role; " + DEM_DOI)
        assert _ma(_j(out[0])) == "khong_du_quyen", actor
        assert out[1] == "0"


def test_het_cho_tru_khi_vuot_suc_chua(pg):  # noqa: F811
    pre = _san(pg, them="update public.club set capacity = 1 where id = '%s'; " % LD)
    out = _chay(pg, "a1", pre, _doi("s2", LD) + "reset role; " + DEM_DOI)
    kq = _j(out[0])
    assert _ma(kq) == "het_cho" and kq["errors"][0]["params"] == {"suc_chua": 1, "dang_giu": 1} and out[1] == "0"
    out = _chay(pg, "a1", pre, _doi("s2", LD, vuot="true") + "reset role; " + _cho_cua("s2") +
                "select vuot_suc_chua from public.manual_move; ")
    assert _j(out[0])["ok"] and _j(out[0])["data"]["vuot_suc_chua"] is True
    assert out[1:] == [LD, "t"]


def test_sai_giai_doan_va_chi_doc(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg, pha="ALLOCATED"), _doi("s1", FD))
    assert _ma(_j(out[0])) == "sai_giai_doan_cho"
    out = _chay(pg, "a1", _san(pg, them=BAT_CHI_DOC), _doi("s1", FD))
    assert _ma(_j(out[0])) == "che_do_chi_doc"


def test_cung_clb_va_clb_khac_buoi(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg), _doi("s1", LD) + _doi("s1", LC))
    assert _ma(_j(out[0])) == "da_o_clb_nay"
    assert _ma(_j(out[1])) == "clb_khac_buoi"


DON = ("insert into public.appeal (id, term_id, org_id, membership_id, day_id, loai, noi_dung, trang_thai) "
       "select '%s', '%s', m.org_id, m.id, '%s', 'diem_sai', 'Điểm thử thách của em bị nhập sai.', 'chap_nhan' "
       "from public.membership m where m.id = %s; ")
DON_S1 = "00000000-0000-4000-8000-0000000a1001"
DON_S2 = "00000000-0000-4000-8000-0000000a1002"


def test_gan_don_c4_dung_em(pg):  # noqa: F811
    pre = _san(pg, them=DON % (DON_S1, TD, DD, MS % U["s1"]) + DON % (DON_S2, TD, DD, MS % U["s2"]))
    out = _chay(pg, "a1", pre, _doi("s1", FD, appeal="'%s'" % DON_S2) + _doi("s1", FD, appeal="'%s'" % DON_S1) +
                "reset role; select appeal_id from public.manual_move; ")
    assert _ma(_j(out[0])) == "don_khong_khop"
    assert _j(out[1])["ok"] and out[2] == DON_S1


def test_don_bi_tu_choi_khong_gan_duoc(pg):  # noqa: F811
    pre = _san(pg, them=DON % (DON_S1, TD, DD, MS % U["s1"]) + "update public.appeal set trang_thai = 'tu_choi'; ")
    out = _chay(pg, "a1", pre, _doi("s1", FD, appeal="'%s'" % DON_S1))
    assert _ma(_j(out[0])) == "don_khong_khop"


CHO_S2 = ("update public.allocation_result set rank = 2, lines = jsonb_build_array("
          "jsonb_build_object('club_id', '%s', 'rank', 1, 'outcome', 'waitlist', 'waitlist_pos', 1), "
          "jsonb_build_object('club_id', '%s', 'rank', 2, 'outcome', 'placed')) "
          "where membership_id = %s; " % (LD, FD, MS % U["s2"]))
LOI_MOI_S2 = "select coalesce((select trang_thai from public.seat_offer where membership_id = %s and club_id = '%s'), '-'); " % (
    MS % U["s2"], LD)


def test_cho_cu_duoc_moi_cho_nguoi_ke_tiep(pg):  # noqa: F811
    pre = _san(pg, them=CHO_S2 + "update public.club set capacity = 1 where id = '%s'; " % LD)
    out = _chay(pg, "a1", pre, _doi("s1", FD) + "reset role; " + LOI_MOI_S2)
    assert _j(out[0])["ok"] and out[1] == "cho"


def test_loi_moi_dang_mo_cua_em_bi_huy(pg):  # noqa: F811
    pre = _san(pg, them=CHO_S2 + "update public.club set capacity = 1 where id = '%s'; " % LD)
    # s1 bỏ chỗ (admin) -> s2 được mời vào LD; rồi admin bỏ chỗ của s2 ở buổi đó -> lời mời của s2 bị huỷ.
    out = _chay(pg, "a1", pre, _doi("s1", None) + _doi("s2", None) + "reset role; " + LOI_MOI_S2 + _cho_cua("s2") +
                "select after -> 'loi_moi_huy' ->> 0 from public.audit_log where action = 'doi_cho_tay' order by id desc limit 1; ")
    assert _j(out[0])["ok"] and _j(out[1])["ok"]
    # chỗ LD lại trống sau khi lời mời bị huỷ; s2 đã có lời mời LD nên không được mời lại (một lời mời mỗi CLB).
    assert out[2:] == ["huy", "-", LD]


def test_du_lieu_trang_cho_admin(pg):  # noqa: F811
    out = _chay(pg, "a1", _san(pg), _doi("s1", FD) + "select public.doi_cho_tay_du_lieu('%s')::text; " % TD)
    d = _j(out[1])["data"]
    hs = {h["ma"] or h["ten"]: h for h in d["hoc_sinh"]}
    assert len(d["hoc_sinh"]) == 2 and all(DD in h["cho"] for h in hs.values())
    clb = {c["name"]: c for c in d["clb"]}
    assert clb["LD"]["dang_giu"] == 0 and clb["FD"]["dang_giu"] == 2
    assert len(d["da_doi"]) == 1 and d["da_doi"][0]["ly_do"] == LY_DO and d["da_doi"][0]["club_id"] == FD


def test_du_lieu_trang_chi_admin(pg):  # noqa: F811
    for actor in ("s1", "c1", "a2"):
        out = _chay(pg, actor, _san(pg), "select public.doi_cho_tay_du_lieu('%s')::text; " % TD)
        assert _ma(_j(out[0])) == "khong_du_quyen", actor


def test_hoc_sinh_khong_doc_duoc_ly_do(pg):  # noqa: F811
    # pre (chủ sở hữu, giả phiên a1) ghi một lần đổi tay; rồi học sinh s1 đọc: thấy thay đổi chỗ, không thấy lý do.
    pre = _san(pg, them="select set_config('request.jwt.claim.sub', '%s', true); " % U["a1"] + _doi("s1", FD))
    out = _chay(pg, "s1", pre, "select count(*) from public.manual_move; "
                "select count(*) from public.placement_change where ly_do = 'admin_doi'; ")
    assert out[-2:] == ["0", "1"]
    out = _chay(pg, "a1", pre, "select count(*) from public.manual_move; ")
    assert out[-1] == "1"
