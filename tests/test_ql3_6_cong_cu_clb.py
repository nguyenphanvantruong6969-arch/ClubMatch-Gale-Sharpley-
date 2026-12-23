# -*- coding: utf-8 -*-
"""QL3..QL6: nhật ký buổi, ban cán sự, hồ sơ tham gia, sự kiện CLB.

Fixture C1: học kỳ TD (PUBLISHED). s1 đang giữ chỗ ở LD (c1 phụ trách), s2 ở FD. Mỗi lần thử nằm trong BEGIN ... ROLLBACK.
`_dong_vai` chạy một lời gọi dưới danh nghĩa người khác trong cùng giao dịch. Dữ liệu MÔ PHỎNG.
"""
import json

import pytest

from test_c1_phan_bo import BAT_CHI_DOC, MOI, _lan, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD, LD, FD = G["TD"], G["LD"], G["FD"]
CHON = "update public.allocation_run set chosen_at = now() where id = %s; " % MOI
HN = "(now() at time zone 'Asia/Ho_Chi_Minh')::date"
ORG = "(select org_id from public.term where id = '%s')" % TD


def _ms(hs):
    """membership của học sinh, tra bằng hàm SQL chạy quyền chủ sở hữu (tạo trong giao dịch, huỷ khi rollback)."""
    return "pg_temp.ms('%s')" % U[hs]


def _san(pha="PUBLISHED", them=""):
    return (
        CHON + "update public.term set phase = '%s' where id = '%s'; " % (pha, TD)
        + "create function pg_temp.ms(u uuid) returns uuid language sql security definer as "
          "$f$ select id from public.membership where user_id = u and role = 'student' $f$; "
          "grant execute on function pg_temp.ms(uuid) to public; "
          "create function pg_temp.ev() returns uuid language sql security definer as $f$ select id from public.club_event $f$; "
          "grant execute on function pg_temp.ev() to public; "
        + them
    )


def _vai(actor, sql):
    """Chạy `sql` (không trả kết quả) với uid của actor, trước thân chính."""
    return "do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); %s end $x$; " % (U[actor], sql)


def _goi(pg, actor, body, pha="PUBLISHED", them=""):  # noqa: F811
    rc, out, err = _as(pg, actor, _lan(pg) + _san(pha, them), body)
    assert rc == 0, err
    return out.splitlines()


def _kq(dong):
    return json.loads(dong)


def _doi(actor):
    return "do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; " % U[actor]


# ------------------------------------------------------------------ QL3
def _ghi_buoi(noi_dung="Luyện tập", dia_diem="Phòng 2", phut="90", lui=0, club=LD):
    return "select public.ghi_buoi('%s', %s - %d, '%s', '%s', %s)::text; " % (club, HN, lui, noi_dung, dia_diem, phut)


@pytest.mark.parametrize("actor", ["c1", "a1"])
def test_ql3_ghi_va_doc(pg, actor):  # noqa: F811
    out = _goi(pg, actor, _ghi_buoi() + "select public.nhat_ky_buoi('%s')::text;" % LD)
    assert _kq(out[0])["ok"]
    b = _kq(out[1])["data"]["buoi"]
    assert [(x["noi_dung"], x["dia_diem"], x["so_phut"]) for x in b] == [("Luyện tập", "Phòng 2", 90)]


def test_ql3_ke_hoach_tuong_lai_khong_tinh_la_buoi_diem_danh(pg):  # noqa: F811
    out = _goi(pg, "c1", _ghi_buoi(lui=-7) + "reset role; select count(*) from public.attendance_session;")
    assert _kq(out[0])["ok"] and out[1] == "0"


def test_ql3_de_trong_thi_xoa(pg):  # noqa: F811
    out = _goi(pg, "c1", _ghi_buoi() + _ghi_buoi("", "", "null") + "select public.nhat_ky_buoi('%s')::text;" % LD)
    assert _kq(out[2])["data"]["buoi"] == []


@pytest.mark.parametrize("kw,ma", [({"phut": "0"}, "du_lieu_sai"), ({"phut": "601"}, "du_lieu_sai"),
                                   ({"lui": 121}, "ngay_buoi_sai"), ({"lui": -121}, "ngay_buoi_sai")])
def test_ql3_du_lieu_sai(pg, kw, ma):  # noqa: F811
    assert _ma(_kq(_goi(pg, "c1", _ghi_buoi(**kw))[0])) == ma


@pytest.mark.parametrize("actor", ["s1", "p1", "a2", "o1", "x1"])
def test_ql3_nguoi_khac(pg, actor):  # noqa: F811
    out = _goi(pg, actor, _ghi_buoi() + "select public.nhat_ky_buoi('%s')::text;" % LD)
    assert [_ma(_kq(x)) for x in out] == ["khong_du_quyen"] * 2


def test_ql3_chi_doc(pg):  # noqa: F811
    assert _ma(_kq(_goi(pg, "c1", _ghi_buoi(), them=BAT_CHI_DOC)[0])) == "che_do_chi_doc"


# ------------------------------------------------------------------ QL4
def _dat(vai="truong", hs="s1", club=LD):
    return "select public.dat_ban_can_su('%s', %s, %s)::text; " % (club, _ms(hs), "null" if vai is None else "'%s'" % vai)


BO_NHIEM = _vai("c1", "perform public.dat_ban_can_su('%s', pg_temp.ms('%s'), 'truong');" % (LD, U["s1"]))


def _ho(tt="co_mat", lui=0, hs="s1", club=LD):
    return ("select public.diem_danh_ho('%s', %s - %d, jsonb_build_array(jsonb_build_object('membership_id', %s, 'trang_thai', '%s')))::text; "
            % (club, HN, lui, _ms(hs), tt))


def test_ql4_bo_nhiem_va_bao(pg):  # noqa: F811
    out = _goi(pg, "c1", _dat() + "select public.ban_can_su('%s')::text; " % LD
               + "reset role; select count(*) from public.notification where kind = 'ban_can_su' and user_id = '%s';" % U["s1"])
    assert _kq(out[0])["ok"] and [x["vai_tro"] for x in _kq(out[1])["data"]["ban"]] == ["truong"] and out[2] == "1"


def test_ql4_chi_thanh_vien_cua_clb(pg):  # noqa: F811
    assert _ma(_kq(_goi(pg, "c1", _dat(hs="s2"))[0])) == "khong_con_trong_clb"


@pytest.mark.parametrize("actor", ["s1", "p1", "a2", "o1"])
def test_ql4_chi_giao_vien_bo_nhiem(pg, actor):  # noqa: F811
    assert _ma(_kq(_goi(pg, actor, _dat())[0])) == "khong_du_quyen"


def test_ql4_diem_danh_ho(pg):  # noqa: F811
    out = _goi(pg, "s1", _ho("co_mat") + "select public.ban_can_su_clb('%s', %s)::text; " % (LD, HN)
               + "reset role; select ho from public.attendance_mark;", them=BO_NHIEM)
    assert _kq(out[0])["ok"], out[0]
    d = _kq(out[1])["data"]
    assert [h["trang_thai"] for h in d["hoc_sinh"]] == ["co_mat"] and d["gv_da_ghi"] is False
    assert "vang_gan_day" not in d["hoc_sinh"][0] and "ma" not in d["hoc_sinh"][0]
    assert out[2] == "t"


def test_ql4_khong_ghi_de_giao_vien(pg):  # noqa: F811
    gv = _vai("c1", "perform public.diem_danh('%s', %s, jsonb_build_array(jsonb_build_object('membership_id', pg_temp.ms('%s'), 'trang_thai', 'vang')));"
              % (LD, HN, U["s1"]))
    out = _goi(pg, "s1", _ho("co_mat") + "reset role; select trang_thai || ho::text from public.attendance_mark;", them=BO_NHIEM + gv)
    assert _ma(_kq(out[0])) == "giao_vien_da_ghi" and out[1] == "vangfalse"


def test_ql4_giao_vien_sua_lai_thi_khoa(pg):  # noqa: F811
    ho = _vai("s1", "perform public.diem_danh_ho('%s', %s, jsonb_build_array(jsonb_build_object('membership_id', pg_temp.ms('%s'), 'trang_thai', 'vang')));"
              % (LD, HN, U["s1"]))
    out = _goi(pg, "c1", "select public.diem_danh('%s', %s, jsonb_build_array(jsonb_build_object('membership_id', %s, 'trang_thai', 'co_mat')))::text; "
               "reset role; select trang_thai || ho::text from public.attendance_mark;" % (LD, HN, _ms("s1")), them=BO_NHIEM + ho)
    assert out[1] == "co_matfalse"


@pytest.mark.parametrize("lui", [-1, 8])
def test_ql4_cua_so_ngay(pg, lui):  # noqa: F811
    assert _ma(_kq(_goi(pg, "s1", _ho(lui=lui), them=BO_NHIEM)[0])) == "ngay_diem_danh_sai"


@pytest.mark.parametrize("actor", ["s2", "c1", "a1", "p1"])
def test_ql4_khong_phai_ban(pg, actor):  # noqa: F811
    assert _ma(_kq(_goi(pg, actor, _ho(), them=BO_NHIEM)[0])) == "khong_du_quyen"


def test_ql4_roi_clb_thi_mat_quyen(pg):  # noqa: F811
    roi = _vai("s1", "perform public.tra_cho('%s', '%s');" % (TD, G["dD"]))
    assert _ma(_kq(_goi(pg, "s1", _ho(), them=BO_NHIEM + roi)[0])) == "khong_du_quyen"


NHAP = "select public.gui_nhap_thong_bao('%s', 'Đổi phòng', 'Thứ sáu học ở phòng 3')::text; " % LD


def test_ql4_nhap_cho_giao_vien_duyet(pg):  # noqa: F811
    out = _goi(pg, "s1", NHAP + "reset role; select count(*) from public.club_notice; "
               "select count(*) from public.notification where kind = 'nhap_thong_bao_clb' and user_id = '%s';" % U["c1"], them=BO_NHIEM)
    assert _kq(out[0])["ok"] and out[1:] == ["0", "1"]


def test_ql4_duyet_thi_gui(pg):  # noqa: F811
    nhap = _vai("s1", "perform public.gui_nhap_thong_bao('%s', 'A', 'B');" % LD)
    out = _goi(pg, "c1", "select public.duyet_nhap_thong_bao((select (x->>'id')::uuid from jsonb_array_elements(public.nhap_thong_bao('%s')->'data') x), true, 'A2', 'B')::text; "
               "reset role; select tieu_de from public.club_notice; select count(*) from public.club_notice_draft;" % LD,
               them=BO_NHIEM + nhap)
    assert _kq(out[0])["ok"], out[0]
    assert out[1:] == ["A2", "0"]


def test_ql4_bo_nhap_khong_gui(pg):  # noqa: F811
    nhap = _vai("s1", "perform public.gui_nhap_thong_bao('%s', 'A', 'B');" % LD)
    out = _goi(pg, "s1", "select public.duyet_nhap_thong_bao((public.ban_can_su_clb('%s', %s)->'data'->'nhap'->0->>'id')::uuid, true, 'A', 'B')::text; "
               "select public.duyet_nhap_thong_bao((public.ban_can_su_clb('%s', %s)->'data'->'nhap'->0->>'id')::uuid, false, null, null)::text; "
               "reset role; select count(*) from public.club_notice; select count(*) from public.club_notice_draft;" % (LD, HN, LD, HN),
               them=BO_NHIEM + nhap)
    assert _ma(_kq(out[0])) == "khong_du_quyen" and _kq(out[1])["ok"] and out[2:] == ["0", "0"]


def test_ql4_toi_da_5_nhap(pg):  # noqa: F811
    out = _goi(pg, "s1", NHAP * 6, them=BO_NHIEM)
    assert _ma(_kq(out[5])) == "qua_nhieu_nhap"


# ------------------------------------------------------------------ QL5
BUOI = (_vai("c1", "perform public.diem_danh('%s', %s - 1, jsonb_build_array(jsonb_build_object('membership_id', pg_temp.ms('%s'), 'trang_thai', 'co_mat')));"
             % (LD, HN, U["s1"]))
        + _vai("c1", "perform public.diem_danh('%s', %s - 8, jsonb_build_array(jsonb_build_object('membership_id', pg_temp.ms('%s'), 'trang_thai', 'vang')));"
               % (LD, HN, U["s1"]))
        + _vai("c1", "perform public.ghi_buoi('%s', %s - 1, 'x', '', 90);" % (LD, HN)))
XAC = "select public.xac_nhan_tham_gia('%s', null)::text; " % LD
CUA_TOI = "select public.ho_so_tham_gia_cua_toi(%s)::text; " % ORG


def test_ql5_so_buoi_so_gio_vai_tro(pg):  # noqa: F811
    out = _goi(pg, "c1", XAC + _doi("s1") + CUA_TOI, them=BUOI + BO_NHIEM)
    assert _kq(out[0])["data"]["so_em"] == 1
    r = _kq(out[1])["data"]["xac_nhan"][0]
    assert (r["so_buoi_co_mat"], r["so_buoi_tong"], r["so_phut"], r["so_buoi_co_gio"], r["vai_tro"]) == (1, 2, 90, 1, "truong")
    assert r["nguoi_xac_nhan"] and r["ho_ten"]


def test_ql5_chua_xac_nhan_thi_chi_la_so_tam(pg):  # noqa: F811
    d = _kq(_goi(pg, "s1", CUA_TOI, them=BUOI)[0])["data"]
    assert d["xac_nhan"] == [] and d["chua_xac_nhan"][0]["so_buoi_co_mat"] == 1


def test_ql5_ban_chup_giu_nguyen_den_khi_xac_nhan_lai(pg):  # noqa: F811
    them = BUOI + _vai("c1", "perform public.xac_nhan_tham_gia('%s', null);" % LD)
    them += _vai("c1", "perform public.diem_danh('%s', %s, jsonb_build_array(jsonb_build_object('membership_id', pg_temp.ms('%s'), 'trang_thai', 'co_mat')));"
                 % (LD, HN, U["s1"]))
    out = _goi(pg, "c1", "select public.ho_so_tham_gia_clb('%s')::text; " % LD + XAC + "select public.ho_so_tham_gia_clb('%s')::text;" % LD, them=them)
    truoc, sau = _kq(out[0])["data"]["hoc_sinh"][0], _kq(out[2])["data"]["hoc_sinh"][0]
    assert truoc["da_xac_nhan"] and truoc["co_thay_doi"] and not sau["co_thay_doi"]


def test_ql5_huy_xac_nhan(pg):  # noqa: F811
    them = BUOI + _vai("c1", "perform public.xac_nhan_tham_gia('%s', null);" % LD)
    out = _goi(pg, "c1", "select public.huy_xac_nhan_tham_gia((public.ho_so_tham_gia_clb('%s')->'data'->'hoc_sinh'->0->>'record_id')::uuid)::text; "
               "reset role; select count(*) from public.participation_record;" % LD, them=them)
    assert _kq(out[0])["ok"] and out[1] == "0"


@pytest.mark.parametrize("actor", ["s1", "p1", "a2", "o1"])
def test_ql5_chi_giao_vien_xac_nhan(pg, actor):  # noqa: F811
    out = _goi(pg, actor, XAC + "select public.ho_so_tham_gia_clb('%s')::text;" % LD, them=BUOI)
    assert [_ma(_kq(x)) for x in out] == ["khong_du_quyen"] * 2


def test_ql5_hoc_sinh_khac_khong_thay(pg):  # noqa: F811
    them = BUOI + _vai("c1", "perform public.xac_nhan_tham_gia('%s', null);" % LD)
    d = _kq(_goi(pg, "s2", CUA_TOI, them=them)[0])["data"]
    assert d["xac_nhan"] == []


# ------------------------------------------------------------------ QL6
def _de_xuat(lui=-7, cho="null", rieng="false", club=LD):
    return ("select public.de_xuat_su_kien('%s', 'Giao lưu', 'Mô tả', 'Sân trường', %s - (%d), 120, %s, %s)::text; "
            % (club, HN, lui, cho, rieng))


def _co_su_kien(lui=-7, cho="null", rieng="false", duyet=True):
    s = _vai("c1", "perform public.de_xuat_su_kien('%s', 'Giao lưu', '', '', %s - (%d), 120, %s, %s);" % (LD, HN, lui, cho, rieng))
    if duyet:
        s += _vai("a1", "perform public.duyet_su_kien((select id from public.club_event), true, '');")
    return s


ID = "(select (x->>'id')::uuid from jsonb_array_elements(public.su_kien_cua_toi(%s)->'data'->'sap_toi') x)" % ORG
DK = "select public.dang_ky_su_kien(%s, true)::text; " % ID


def test_ql6_de_xuat_va_bao_admin(pg):  # noqa: F811
    out = _goi(pg, "c1", _de_xuat() + "reset role; select trang_thai from public.club_event; "
               "select count(*) from public.notification where kind = 'su_kien_de_xuat' and user_id = '%s';" % U["a1"])
    assert _kq(out[0])["ok"] and out[1:] == ["de_xuat", "1"]


def test_ql6_ngay_qua_khu_bi_tu_choi(pg):  # noqa: F811
    assert _ma(_kq(_goi(pg, "c1", _de_xuat(lui=1))[0])) == "ngay_su_kien_sai"


@pytest.mark.parametrize("actor", ["c1", "s1", "a2"])
def test_ql6_chi_admin_duyet(pg, actor):  # noqa: F811
    out = _goi(pg, actor, "select public.duyet_su_kien(pg_temp.ev(), true, '')::text;",
               them=_co_su_kien(duyet=False))
    assert _ma(_kq(out[0])) == "khong_du_quyen"


def test_ql6_chua_duyet_thi_hoc_sinh_khong_thay(pg):  # noqa: F811
    d = _kq(_goi(pg, "s1", "select public.su_kien_cua_toi(%s)::text;" % ORG, them=_co_su_kien(duyet=False))[0])["data"]
    assert d["sap_toi"] == []


def test_ql6_tu_choi_can_ly_do(pg):  # noqa: F811
    out = _goi(pg, "a1", "select public.duyet_su_kien(pg_temp.ev(), false, '')::text;", them=_co_su_kien(duyet=False))
    assert _ma(_kq(out[0])) == "thieu_ly_do"


def test_ql6_dang_ky_va_huy(pg):  # noqa: F811
    out = _goi(pg, "s2", DK + DK + "reset role; select count(*) from public.club_event_signup; " + _doi("s2")
               + "set local role authenticated; select public.dang_ky_su_kien(%s, false)::text; reset role; select count(*) from public.club_event_signup;" % ID,
               them=_co_su_kien())
    assert _kq(out[0])["ok"] and out[2] == "1" and _kq(out[3])["ok"] and out[4] == "0"


def test_ql6_het_cho(pg):  # noqa: F811
    them = _co_su_kien(cho="1") + _vai("s2", "perform public.dang_ky_su_kien((public.su_kien_cua_toi(%s)->'data'->'sap_toi'->0->>'id')::uuid, true);" % ORG)
    assert _ma(_kq(_goi(pg, "s1", DK, them=them)[0])) == "su_kien_het_cho"


def test_ql6_chi_thanh_vien(pg):  # noqa: F811
    out = _goi(pg, "s2", "select public.su_kien_cua_toi(%s)::text;" % ORG, them=_co_su_kien(rieng="true"))
    assert _kq(out[0])["data"]["sap_toi"] == []


@pytest.mark.parametrize("actor", ["p1", "c1", "a1", "o1"])
def test_ql6_chi_hoc_sinh_dang_ky(pg, actor):  # noqa: F811
    out = _goi(pg, actor, "select public.dang_ky_su_kien(pg_temp.ev(), true)::text;",
               them=_co_su_kien())
    assert _ma(_kq(out[0])) == "khong_du_quyen"


def test_ql6_tong_ket(pg):  # noqa: F811
    them = _co_su_kien(lui=0) + _vai("s1", "perform public.dang_ky_su_kien((public.su_kien_cua_toi(%s)->'data'->'sap_toi'->0->>'id')::uuid, true);" % ORG)
    out = _goi(pg, "c1", "select public.tong_ket_su_kien((select (x->>'id')::uuid from jsonb_array_elements(public.su_kien_quan_ly('%s')->'data'->'su_kien') x), "
               "array[%s], 'Vui')::text; " % (TD, _ms("s1")) + _doi("s1") + "select public.su_kien_cua_toi(%s)::text;" % ORG, them=them)
    assert _kq(out[0])["ok"], out[0]
    d = _kq(out[1])["data"]
    assert [x["ten"] for x in d["da_tham_gia"]] == ["Giao lưu"] and d["sap_toi"] == []


def test_ql6_chua_toi_ngay_thi_chua_tong_ket(pg):  # noqa: F811
    out = _goi(pg, "c1", "select public.tong_ket_su_kien((select (x->>'id')::uuid from jsonb_array_elements(public.su_kien_quan_ly('%s')->'data'->'su_kien') x), "
               "'{}'::uuid[], '')::text;" % TD, them=_co_su_kien(lui=-7))
    assert _ma(_kq(out[0])) == "chua_toi_ngay"


def test_ql6_huy_bao_nguoi_dang_ky(pg):  # noqa: F811
    them = _co_su_kien() + _vai("s1", "perform public.dang_ky_su_kien((public.su_kien_cua_toi(%s)->'data'->'sap_toi'->0->>'id')::uuid, true);" % ORG)
    out = _goi(pg, "c1", "select public.huy_su_kien((select (x->>'id')::uuid from jsonb_array_elements(public.su_kien_quan_ly('%s')->'data'->'su_kien') x), 'Mưa')::text; "
               "reset role; select count(*) from public.notification where kind = 'su_kien_huy' and user_id = '%s';" % (TD, U["s1"]), them=them)
    assert _kq(out[0])["ok"] and out[1] == "1"


def test_bang_moi_khong_doc_thang_duoc(pg):  # noqa: F811
    for bang in ("club_session_log", "club_officer", "club_notice_draft", "participation_record", "club_event", "club_event_signup"):
        rc, _, err = _as(pg, "a1", "", "select * from public.%s;" % bang)
        assert rc != 0 and "permission denied" in err, bang


# ------------------------------------------------------------------ lỗi do người kiểm tìm ra
def test_ql4_giao_vien_xoa_duoc_buoi_ban_can_su_ghi_nham(pg):  # noqa: F811
    ho = _vai("s1", "perform public.diem_danh_ho('%s', %s, jsonb_build_array(jsonb_build_object('membership_id', pg_temp.ms('%s'), 'trang_thai', 'co_mat')));"
              % (LD, HN, U["s1"]))
    xoa = "select public.xoa_buoi_ho('%s', %s)::text; " % (LD, HN)
    out = _goi(pg, "c1", xoa + "reset role; select count(*) from public.attendance_session;", them=BO_NHIEM + ho)
    assert _kq(out[0])["ok"] and out[1] == "0"
    assert _ma(_kq(_goi(pg, "s1", xoa, them=BO_NHIEM + ho)[0])) == "khong_du_quyen"


def test_ql4_khong_xoa_buoi_giao_vien_ghi(pg):  # noqa: F811
    out = _goi(pg, "c1", "select public.xoa_buoi_ho('%s', %s - 1)::text; " % (LD, HN), them=BUOI)
    assert _ma(_kq(out[0])) == "giao_vien_da_ghi"


def test_ql4_doi_qua_lai_chi_bao_vang_mot_lan(pg):  # noqa: F811
    out = _goi(pg, "s1", _ho("vang") + _ho("co_mat") + _ho("vang")
               + "reset role; select count(*) from public.notification where kind = 'vang_canh_bao';", them=BO_NHIEM)
    assert out[-1] == "1"


def test_ql5_truong_cu_giu_vai_tro_trong_ho_so(pg):  # noqa: F811
    cu = "update public.club_officer set created_at = now() - interval '30 days'; "
    bo = _vai("c1", "perform public.dat_ban_can_su('%s', pg_temp.ms('%s'), null);" % (LD, U["s1"]))
    out = _goi(pg, "c1", "select public.ban_can_su('%s')::text; select public.ho_so_tham_gia_clb('%s')::text;" % (LD, LD),
               them=BUOI + BO_NHIEM + cu + bo)
    assert _kq(out[0])["data"]["ban"] == []
    assert _kq(out[1])["data"]["hoc_sinh"][0]["vai_tro"] == "truong"
    assert _ma(_kq(_goi(pg, "s1", _ho(), them=BO_NHIEM + cu + bo)[0])) == "khong_du_quyen"


def test_ql5_bo_nham_ngay_thi_khong_luu_vai_tro(pg):  # noqa: F811
    bo = _vai("c1", "perform public.dat_ban_can_su('%s', pg_temp.ms('%s'), null);" % (LD, U["s1"]))
    out = _goi(pg, "c1", "select public.ho_so_tham_gia_clb('%s')::text;" % LD, them=BUOI + BO_NHIEM + bo)
    assert _kq(out[0])["data"]["hoc_sinh"][0]["vai_tro"] == "thanh_vien"


def test_ql6_hoc_ky_luu_tru_thi_dong_su_kien(pg):  # noqa: F811
    luu = "update public.term set phase = 'ARCHIVED' where id = '%s'; " % TD
    out = _goi(pg, "s1", "select public.su_kien_cua_toi(%s)::text; select public.dang_ky_su_kien(pg_temp.ev(), true)::text;" % ORG,
               them=_co_su_kien() + luu)
    assert _kq(out[0])["data"]["sap_toi"] == [] and _ma(_kq(out[1])) == "su_kien_dong_dang_ky"
    out = _goi(pg, "a1", "select public.duyet_su_kien(pg_temp.ev(), true, '')::text;", them=_co_su_kien(duyet=False) + luu)
    assert _ma(_kq(out[0])) == "sai_giai_doan_cho"


def test_ql6_khong_duyet_su_kien_da_qua_ngay(pg):  # noqa: F811
    cu = "update public.club_event set ngay = %s - 1; " % HN
    out = _goi(pg, "a1", "select public.duyet_su_kien(pg_temp.ev(), true, '')::text;", them=_co_su_kien(duyet=False) + cu)
    assert _ma(_kq(out[0])) == "ngay_su_kien_sai"
