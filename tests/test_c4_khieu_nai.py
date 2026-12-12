# -*- coding: utf-8 -*-
"""C4: báo sai dữ liệu trong 3 ngày (appeal, gui_khieu_nai, xu_ly_khieu_nai, ds_khieu_nai).

Fixture của C1: học kỳ TD (O1), s1 vào LD, s2 vào FD; lần xếp được chọn rồi học kỳ sang APPEAL. Mỗi lần thử nằm trong
BEGIN ... ROLLBACK.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, MOI, MS, _doc, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD = G["TD"]
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
KHANG = "update public.term set phase = 'APPEAL', phase_changed_at = now() - interval '%s hours' where id = '%s'; "
GUI = "select public.gui_khieu_nai('%s', %%s, '%%s', '%%s')::text;" % TD
ND = "Điểm thử thách của em bị ghi thiếu 10 điểm."
MOT = "'00000000-0000-4000-8000-0000000000c4'::uuid"


def _pre(pg, gio=1, them=""):  # noqa: F811
    return _lan(pg) + CHON + (KHANG % (gio, TD)) + them


def _gui(pg, actor, day="null", loai="diem_sai", nd=ND, pre=None):  # noqa: F811
    rc, out, err = _as(pg, actor, _pre(pg) if pre is None else pre, GUI % (day, loai, nd))
    assert rc == 0, err
    return json.loads(out.splitlines()[-1])


def _co_don(pg, actor="s1"):  # noqa: F811
    """Tiền đề: actor đã gửi một khiếu nại (chèn với quyền chủ để thử bước xử lý)."""
    return _pre(pg, them="insert into public.appeal (id, term_id, org_id, membership_id, loai, noi_dung) "
                         "select %s, '%s', org_id, id, 'diem_sai', '%s' from public.membership where id = %s; "
                         % (MOT, TD, ND, MS % U[actor]))


def _xu_ly(pg, actor, trang_thai, tra_loi, pre=None, sau=""):  # noqa: F811
    rc, out, err = _as(pg, actor, _co_don(pg) if pre is None else pre,
                       "select public.xu_ly_khieu_nai(%s, '%s', %s)::text;" % (MOT, trang_thai, tra_loi) + sau)
    assert rc == 0, err
    return out.splitlines()


def test_hoc_sinh_gui_duoc_va_admin_duoc_bao(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", _pre(pg), (GUI % ("'%s'" % G["dD"], "phieu_sai", ND))
                       + "select loai || ':' || trang_thai || ':' || (day_id is not null) from public.appeal;")
    assert rc == 0, err
    kq, dong = out.splitlines()[-2:]
    kq = json.loads(kq)
    assert kq["ok"] and kq["data"]["id"]
    assert dong == "phieu_sai:cho:true"


def test_thong_bao_va_audit(pg):  # noqa: F811
    sql = (GUI % ("null", "diem_sai", ND)) + (
        "reset role; select (select count(*) from public.notification n join public.membership m on m.user_id = n.user_id "
        "and m.org_id = n.org_id where n.kind = 'khieu_nai_moi' and m.role = 'school_admin')::text || ':' || "
        "(select count(*) from public.notification where kind = 'khieu_nai_moi' and user_id = '%s')::text || ':' || "
        "(select count(*) from public.audit_log where action = 'khieu_nai_gui')::text;" % U["s1"])
    rc, out, err = _as(pg, "s1", _pre(pg), sql)
    assert rc == 0, err
    so_admin, cho_hs, audit = out.splitlines()[-1].split(":")
    assert int(so_admin) >= 1 and cho_hs == "0" and audit == "1"


@pytest.mark.parametrize("loai,nd", [("ten_la", ND), ("diem_sai", "ngắn"), ("khac", "x" * 1001), ("khac", "          ")])
def test_du_lieu_sai(pg, loai, nd):  # noqa: F811
    assert _ma(_gui(pg, "s1", loai=loai, nd=nd)) == "du_lieu_sai"


def test_buoi_cua_hoc_ky_khac_la_sai(pg):  # noqa: F811
    assert _ma(_gui(pg, "s1", day="gen_random_uuid()")) == "du_lieu_sai"


@pytest.mark.parametrize("actor", ["s3", "a1", "c1", "p1", "o1"])
def test_khong_co_ket_qua_thi_khong_gui(pg, actor):  # noqa: F811
    assert _ma(_gui(pg, actor)) == "khong_du_quyen"


def test_ngoai_han(pg):  # noqa: F811
    assert _ma(_gui(pg, "s1", pre=_pre(pg, gio=73))) == "ngoai_han_khieu_nai"
    assert _gui(pg, "s1", pre=_pre(pg, gio=71))["ok"]
    cong_bo = _lan(pg) + CHON + "update public.term set phase = 'PUBLISHED' where id = '%s';" % TD
    assert _ma(_gui(pg, "s1", pre=cong_bo)) == "ngoai_han_khieu_nai"


def test_toi_da_ba_khieu_nai(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", _pre(pg), (GUI % ("null", "diem_sai", ND)) * 4)
    assert rc == 0, err
    kq = [json.loads(x) for x in out.splitlines()[-4:]]
    assert [k["ok"] for k in kq] == [True, True, True, False]
    assert kq[3]["errors"][0]["code"] == "qua_nhieu_khieu_nai"


def test_che_do_chi_doc(pg):  # noqa: F811
    assert _ma(_gui(pg, "s1", pre=_pre(pg, them=BAT_CHI_DOC))) == "che_do_chi_doc"


def test_anon_khong_goi_duoc(pg):  # noqa: F811
    for sql in (GUI % ("null", "diem_sai", ND), "select public.ds_khieu_nai('%s');" % TD,
                "select public.xu_ly_khieu_nai(gen_random_uuid(), 'dang_xem', null);"):
        rc, _, _ = pg.as_actor("anon", sql)
        assert rc != 0


@pytest.mark.parametrize("actor,ky_vong", [("s1", "1"), ("s2", "0"), ("a1", "1"), ("a2", "0"), ("z1", "1"), ("c1", "0"), ("p1", "0")])
def test_ai_doc_duoc_khieu_nai(pg, actor, ky_vong):  # noqa: F811
    assert _doc(pg, actor, _co_don(pg), "select count(*) from public.appeal;") == ky_vong


@pytest.mark.parametrize("actor", ["s1", "a1", "z1"])
def test_khong_ai_ghi_thang(pg, actor):  # noqa: F811
    for dml in ("update public.appeal set trang_thai = 'chap_nhan'", "delete from public.appeal",
                "insert into public.appeal (term_id, org_id, membership_id, loai, noi_dung) select '%s', org_id, id, 'khac', '%s' "
                "from public.membership where id = %s" % (TD, ND, MS % U["s1"])):
        rc, _, _ = _as(pg, actor, _co_don(pg), dml + ";")
        assert rc != 0, dml


def test_admin_xu_ly_va_hoc_sinh_duoc_bao(pg):  # noqa: F811
    dong = _xu_ly(pg, "a1", "chap_nhan", "'Đã sửa điểm, kết quả sẽ được cập nhật.'",
                  sau="reset role; select trang_thai || ':' || (xu_ly_boi = '%s') from public.appeal; "
                      "select count(*) from public.notification where kind = 'khieu_nai_tra_loi' and user_id = '%s'; "
                      "select count(*) from public.audit_log where action = 'khieu_nai_xu_ly';" % (U["a1"], U["s1"]))
    assert json.loads(dong[-4])["ok"]
    assert dong[-3:] == ["chap_nhan:true", "1", "1"]


def test_dang_xem_khong_bao_hoc_sinh(pg):  # noqa: F811
    dong = _xu_ly(pg, "a1", "dang_xem", "null",
                  sau="reset role; select count(*) from public.notification where kind = 'khieu_nai_tra_loi';")
    assert json.loads(dong[-2])["ok"] and dong[-1] == "0"


@pytest.mark.parametrize("trang_thai,tra_loi", [("chap_nhan", "null"), ("tu_choi", "'ok'"), ("cho", "'Quay về chờ'"), ("la", "'Câu trả lời'")])
def test_xu_ly_du_lieu_sai(pg, trang_thai, tra_loi):  # noqa: F811
    assert _ma(json.loads(_xu_ly(pg, "a1", trang_thai, tra_loi)[-1])) == "du_lieu_sai"


@pytest.mark.parametrize("actor", ["a2", "s1", "c1", "p1"])
def test_nguoi_ngoai_khong_xu_ly(pg, actor):  # noqa: F811
    assert _ma(json.loads(_xu_ly(pg, actor, "dang_xem", "null")[-1])) == "khong_du_quyen"


def test_luu_tru_thi_khong_xu_ly(pg):  # noqa: F811
    pre = _co_don(pg) + "update public.term set phase = 'ARCHIVED' where id = '%s';" % TD
    assert _ma(json.loads(_xu_ly(pg, "a1", "dang_xem", "null", pre=pre)[-1])) == "khieu_nai_da_luu_tru"


def test_ds_khieu_nai_cho_admin(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _co_don(pg), "select public.ds_khieu_nai('%s')::text;" % TD)
    assert rc == 0, err
    kq = json.loads(out.splitlines()[-1])
    assert kq["ok"] and len(kq["data"]) == 1
    assert kq["data"][0]["loai"] == "diem_sai" and kq["data"][0]["trang_thai"] == "cho"
    for actor in ("a2", "s1", "c1"):
        rc, out, err = _as(pg, actor, _co_don(pg), "select public.ds_khieu_nai('%s')::text;" % TD)
        assert rc == 0, err
        assert _ma(json.loads(out.splitlines()[-1])) == "khong_du_quyen"
