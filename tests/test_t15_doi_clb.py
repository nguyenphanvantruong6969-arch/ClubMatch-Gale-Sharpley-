# -*- coding: utf-8 -*-
"""T1-5 "Cơ hội thứ hai": BS2 vòng 2 phạm vi `doi_clb` (đổi CLB trên chỗ dư, danh sách chờ đi trước, ưu tiên đóng băng).

Fixture của C1/C3 (học kỳ TD, buổi dD, CLB LD giới hạn 5 chỗ, FD tự do) + 6 học sinh q1..q6 + CLB CE (giới hạn 3), CF (giới hạn 2),
CS (tuyển chọn 3, điểm đạt 5). Lần xếp vòng 1 do từng test dựng (kể cả dòng chờ C6 trong `lines`), rồi học kỳ sang MONITORING,
công bố cách đây 15 ngày (audit_log, như BS1). Mỗi lần thử nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import json

import pytest  # noqa: F401

from test_c1_phan_bo import BAT_CHI_DOC, MS, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD = G["TD"]
HS = ["q%d" % i for i in range(1, 7)]
for _i, _h in enumerate(HS):
    U[_h] = "00000000-0000-0000-0000-0000000015%02x" % (0xa1 + _i)
CLB = {"CE": ("LIMITED", 3), "CF": ("LIMITED", 2), "CS": ("SELECTIVE", 3)}
for _i, _c in enumerate(CLB):
    G[_c] = "00000000-0000-0000-0000-0000000015%02x" % (0xc1 + _i)
CH_CS = "00000000-0000-0000-0000-0000000015d1"

NEN = (
    "insert into auth.users (id, email) values %s; " % ", ".join("('%s', '%s@t.test')" % (U[h], h) for h in HS)
    + "insert into public.profile (user_id, full_name, dob_year) values %s; " % ", ".join("('%s', 'u %s', 2008)" % (U[h], h) for h in HS)
    + "insert into public.membership (org_id, user_id, role, status, student_code) select org_id, u, 'student', 'active', c "
      "from public.term, (values %s) v(u, c) where id = '%s'; " % (", ".join("('%s'::uuid, 'T15%s')" % (U[h], h) for h in HS), TD)
    + "insert into public.club (id, term_id, day_id, name, type, capacity, approved, created_by) values %s; "
    % ", ".join("('%s', '%s', '%s', '%s', '%s', %d, true, '%s')" % (G[c], TD, G["dD"], c, t, n, U["a1"]) for c, (t, n) in CLB.items())
    + "insert into public.challenge (id, club_id, kind, duration_sec, pass_mark, opens_at, closes_at) values "
      "('%s', '%s', 'QUIZ', 600, 5, now() - interval '40 days', now() - interval '30 days'); " % (CH_CS, G["CS"])
)


def ms(hs):
    return MS % U[hs]


def dong(hs, club=None, rank=None, lottery=None, cho=()):
    """Một dòng kết quả vòng 1 (jsonb). `cho`: [(CLB, hạng trong danh sách, vị trí chờ)] -> dòng chờ C6 trong `lines`."""
    lines = ", ".join("jsonb_build_object('club_id', '%s', 'rank', %d, 'outcome', 'waitlist', 'waitlist_pos', %d)" % (G[c], r, p)
                      for c, r, p in cho)
    so = lottery if lottery is not None else (["s1", "s2"] + HS).index(hs) + 1
    return ("jsonb_build_object('membership_id', %s, 'day_id', '%s', 'club_id', %s::uuid, 'rank', %s, 'tier', 'regular', 'round', 1, "
            "'lottery_no', %d, 'reason', '', 'lines', jsonb_build_array(%s))"
            % (ms(hs), G["dD"], "null" if club is None else "'%s'" % G[club], "null" if rank is None else rank, so, lines))


def vong1(*rows, phase="MONITORING", ngay_cong_bo=15):  # ngay_cong_bo None: chưa từng công bố
    """SQL quyền chủ: dữ liệu nền + khoá hạt giống + ghi/chọn lần xếp vòng 1 + giai đoạn + mốc công bố (audit_log)."""
    body = ("perform public.lay_hat_giong('%s', '%s'); perform public.ghi_lan_xep('%s', '%s', "
            "(select seed from public.term_lottery where term_id = '%s'), '%s', '%s', jsonb_build_array(%s));"
            % (TD, U["a1"], TD, U["a1"], TD, "1" * 64, "a" * 64, ", ".join(rows)))
    return (NEN + "set local role service_role; do $x$ begin " + body + " end $x$; reset role; "
            "update public.allocation_run set chosen_at = now() where term_id = '%s' and vong = 1; "
            "update public.term set phase = '%s' where id = '%s'; " % (TD, phase, TD)
            + ("" if ngay_cong_bo is None else
               "insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after, at) "
            "select org_id, null, 'chuyen_giai_doan', 'term', id, '{\"phase\":\"ALLOCATED\"}', '{\"phase\":\"PUBLISHED\"}', "
            "now() - interval '%d days' from public.term where id = '%s'; " % (ngay_cong_bo, TD)))


def chay(pg, actor, pre, *cau):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, " ".join(cau))
    assert rc == 0, err
    return [json.loads(x) if x[:1] in "{[" else x for x in out.splitlines()]


def dv(pg, pre, body):  # noqa: F811
    """pre với quyền chủ, body với vai service_role (đọc hàm app.*)."""
    rc, out, err = pg.psql("begin; %s set local role service_role; %s rollback;" % (pre, body))
    assert rc == 0, err
    return out.splitlines()


def moi(hs, club, trang_thai="cho"):
    """Một lời mời C6 (quyền chủ)."""
    return ("insert into public.seat_offer (term_id, org_id, club_id, day_id, membership_id, het_luc, trang_thai) select '%s', org_id, '%s', '%s', %s, "
            "now() + interval '1 day', '%s' from public.term where id = '%s'; " % (TD, G[club], G["dD"], ms(hs), trang_thai, TD))


def chi_tieu(club, ham="vong2_chi_tieu_doi"):
    return "select concat_ws(',', suc_chua, dang_giu, loi_moi_mo, con_lai) from app.%s('%s') where club_id = '%s';" % (ham, TD, G[club])


# ------------------------------------------------------------------ L0 / L1: chỗ dư
# Vòng 1: s1, q1 ở LD; q2 ở CF (nguyện vọng 2) và đứng chờ LD (hạng 1, vị trí 1); q3 ở FD.
CO_NGUOI_CHO = (dong("s1", "LD", 1), dong("q1", "LD", 1), dong("q2", "CF", 2, cho=[("LD", 1, 1)]), dong("q3", "FD", 1))


def test_l0_chua_co_cho_dem_cho_dang_giu_cho_w1(pg):  # noqa: F811
    """L0 b (ghi nhận, không sửa): q2 đang vướng lời mời mở ở CE nên C6 (B6) cố ý để trống chỗ ở LD cho q2; phạm vi cũ
    `chua_co_cho` vẫn đếm chỗ đó là còn (5 - 2 = 3). Quy tắc 1: số của `chua_co_cho` giữ nguyên; xem "Needs Truong"."""
    pre = vong1(*CO_NGUOI_CHO) + moi("q2", "CE")
    assert dv(pg, pre, chi_tieu("LD", "vong2_chi_tieu")) == ["5,2,0,3"]


def test_doi_clb_dong_cho_dang_giu_b6(pg):  # noqa: F811
    pre = vong1(*CO_NGUOI_CHO) + moi("q2", "CE")
    assert dv(pg, pre, chi_tieu("LD")) == ["5,2,0,0"]


def test_doi_clb_dong_clb_con_nguoi_cho_du_dieu_kien(pg):  # noqa: F811
    assert dv(pg, vong1(*CO_NGUOI_CHO), chi_tieu("LD")) == ["5,2,0,0"]
    assert dv(pg, vong1(*CO_NGUOI_CHO), "select co_nguoi_cho from app.vong2_chi_tieu_doi('%s') where club_id = '%s';" % (TD, G["LD"])) == ["t"]


def test_doi_clb_mo_khi_nguoi_cho_da_tung_duoc_moi(pg):  # noqa: F811
    """Cùng vị từ với moi_cho_trong: em đã có lời mời của CLB này (dù đã từ chối) không còn là người chờ."""
    pre = vong1(*CO_NGUOI_CHO) + moi("q2", "LD", "tu_choi")
    assert dv(pg, pre, chi_tieu("LD")) == ["5,2,0,3"]


def test_doi_clb_mo_khi_nguoi_cho_da_co_cho_tot_hon(pg):  # noqa: F811
    rows = (dong("s1", "LD", 1), dong("q1", "LD", 1), dong("q2", "CF", 1, cho=[("LD", 2, 1)]))
    assert dv(pg, vong1(*rows), chi_tieu("LD")) == ["5,2,0,3"]


def test_doi_clb_tru_loi_moi_mo_nhu_bs2(pg):  # noqa: F811
    rows = (dong("s1", "LD", 1), dong("q1", "CE", 1))
    pre = vong1(*rows) + moi("q2", "CE")
    assert dv(pg, pre, chi_tieu("CE")) == ["3,1,1,1"]
    assert dv(pg, pre, chi_tieu("CE", "vong2_chi_tieu")) == ["3,1,1,1"]


def test_doi_clb_clb_tu_do_khong_gioi_han(pg):  # noqa: F811
    sql = "select concat_ws(',', loai, coalesce(con_lai::text, 'null')) from app.vong2_chi_tieu_doi('%s') where club_id = '%s';" % (TD, G["FD"])
    assert dv(pg, vong1(dong("q3", "FD", 1)), sql) == ["FREE,null"]


def test_ung_vien_c6_dung_chung_voi_moi_cho_trong(pg):  # noqa: F811
    """moi_cho_trong đọc ứng viên từ app.c6_ung_vien: q2 được mời vào chỗ trống ở LD như trước."""
    pre = vong1(*CO_NGUOI_CHO)
    out = dv(pg, pre, "select count(*) from app.c6_ung_vien('%s'); select app.moi_cho_trong('%s'); "
                      "select count(*) from public.seat_offer where club_id = '%s' and trang_thai = 'cho';" % (G["LD"], G["LD"], G["LD"]))
    assert out == ["1", "1", "1"], out


# ------------------------------------------------------------------ L2: phạm vi, cửa sổ, ai đủ điều kiện
def ar(user, stmt):
    """Câu SQL chạy với vai authenticated + uid của `user` (trong phần chuẩn bị), rồi trả lại quyền chủ."""
    return ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); perform %s; end $$; reset role; "
            % (U[user], stmt))


def mo_sql(het_han="null", cho_vang="false", tran="null", term=TD):
    return "public.mo_vong_2('%s', %s, 'doi_clb', %s, %s)" % (term, het_han, cho_vang, tran)


MO = "select %s::text;" % mo_sql()
DONG = "select public.dong_vong_2('%s', 'doi_clb')::text;" % TD
# Vòng 1 thường: s1, q1 ở LD; q2 ở CE; q3 ở FD; q4 chưa có chỗ; s2 ở CE.
CO_BAN = (dong("s1", "LD", 1), dong("s2", "CE", 1), dong("q1", "LD", 2), dong("q2", "CE", 1), dong("q3", "FD", 1), dong("q4"))
DK = "select string_agg(right(membership_id::text, 4), ',' order by membership_id) from app.vong2_du_dieu_kien_doi('%s', %s);"


def test_mo_doi_clb_trong_cua_so_14_18(pg):  # noqa: F811
    kq = chay(pg, "a1", vong1(*CO_BAN), MO)[0]
    assert kq["ok"] and kq["data"]["hoc_sinh"] == 5, kq


@pytest.mark.parametrize("ngay", [13, 18, 30])
def test_ngoai_cua_so_bi_tu_choi(pg, ngay):  # noqa: F811
    assert _ma(chay(pg, "a1", vong1(*CO_BAN, ngay_cong_bo=ngay), MO)[0]) == "vong_2_ngoai_cua_so"


def test_chua_cong_bo_khong_co_moc(pg):  # noqa: F811
    assert _ma(chay(pg, "a1", vong1(*CO_BAN, ngay_cong_bo=None), MO)[0]) == "vong_2_ngoai_cua_so"


@pytest.mark.parametrize("phase", ["PUBLISHED", "APPEAL", "ARCHIVED"])
def test_sai_giai_doan(pg, phase):  # noqa: F811
    assert _ma(chay(pg, "a1", vong1(*CO_BAN, phase=phase), MO)[0]) == "sai_giai_doan_vong_2"


@pytest.mark.parametrize("actor", ["s1", "c1", "a2", "o1"])
def test_chi_admin_mo(pg, actor):  # noqa: F811
    assert _ma(chay(pg, actor, vong1(*CO_BAN), MO)[0]) == "khong_du_quyen"


def test_che_do_chi_doc(pg):  # noqa: F811
    assert _ma(chay(pg, "a1", vong1(*CO_BAN) + BAT_CHI_DOC, MO)[0]) == "che_do_chi_doc"


@pytest.mark.parametrize("tham", [("null", "false", "0"), ("null", "null", "null"), ("now() - interval '1 hour'", "false", "null")])
def test_tham_so_sai(pg, tham):  # noqa: F811
    assert _ma(chay(pg, "a1", vong1(*CO_BAN), "select %s::text;" % mo_sql(*tham))[0]) == "du_lieu_sai"


def test_han_bi_cat_o_ngay_18(pg):  # noqa: F811
    out = chay(pg, "a1", vong1(*CO_BAN), "select %s::text;" % mo_sql("now() + interval '30 days'"),
               "select (het_han <= (select min(at) from public.audit_log where action = 'chuyen_giai_doan') + interval '18 days' + interval '1 second')::text "
               "from public.round2_window where pham_vi = 'doi_clb';")
    assert out[0]["ok"] and out[1] == "true", out


def test_luu_cho_vang_va_tran_roi(pg):  # noqa: F811
    out = dv(pg, vong1(*CO_BAN) + ar("a1", mo_sql(cho_vang="true", tran="2")),
             "select concat_ws(',', pham_vi, trang_thai, cho_vang, tran_roi_clb) from public.round2_window;")
    assert out == ["doi_clb,mo,t,2"]


def test_mo_hai_lan_dong_mo_lai(pg):  # noqa: F811
    a, b, c, d, e = chay(pg, "a1", vong1(*CO_BAN), MO, MO, DONG, DONG, MO)
    assert a["ok"] and _ma(b) == "vong_2_da_mo" and c["ok"] and _ma(d) == "vong_2_da_dong" and e["ok"]


def test_mot_cua_mo_moi_hoc_ky(pg):  # noqa: F811
    """Cửa chua_co_cho mở từ lúc PUBLISHED vẫn còn mở khi sang MONITORING: không mở doi_clb chồng lên."""
    cu = ("insert into public.round2_window (term_id, org_id, base_run_id) select id, org_id, "
          "(select id from public.allocation_run where vong = 1) from public.term where id = '%s'; " % TD)
    assert _ma(chay(pg, "a1", vong1(*CO_BAN) + cu, MO)[0]) == "vong_2_pham_vi_khac_dang_mo"


def test_hai_pham_vi_cung_hoc_ky(pg):  # noqa: F811
    """chua_co_cho đã công bố (vòng 2 của BS2) rồi doi_clb mở: hai dòng cửa, BS2 vẫn đọc đúng dòng của mình."""
    cu = ("insert into public.round2_window (term_id, org_id, base_run_id, trang_thai, run_id, published_at) select t.id, t.org_id, r.id, 'cong_bo', r.id, now() "
          "from public.term t, (select id from public.allocation_run where vong = 1) r where t.id = '%s'; " % TD)
    out = chay(pg, "a1", vong1(*CO_BAN) + cu, MO, "select string_agg(pham_vi || ':' || trang_thai, ',' order by pham_vi) from public.round2_window;",
               "select public.vong2_tong_quan('%s')::text;" % TD)
    assert out[0]["ok"] and out[1] == "chua_co_cho:cong_bo,doi_clb:mo" and out[2]["data"]["cua"]["trang_thai"] == "cong_bo", out


def test_du_dieu_kien_chi_em_dang_co_cho(pg):  # noqa: F811
    out = dv(pg, vong1(*CO_BAN), DK % (TD, "false"))[0].split(",")
    assert len(out) == 5   # s1, s2, q1, q2, q3 (q4 chưa có chỗ: thuộc chua_co_cho)


def test_em_nha_do_vang_chi_khi_bat(pg):  # noqa: F811
    vang = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, ly_do) values ('%s', %s, '%s', null, 'vang'); "
            % (TD, ms("q3"), G["dD"]))
    assert len(dv(pg, vong1(*CO_BAN) + vang, DK % (TD, "false"))[0].split(",")) == 4
    assert len(dv(pg, vong1(*CO_BAN) + vang, DK % (TD, "true"))[0].split(",")) == 5
    tra = vang.replace("'vang'", "'tra_cho'")
    assert len(dv(pg, vong1(*CO_BAN) + tra, DK % (TD, "true"))[0].split(",")) == 4   # tự trả chỗ: không phải D6


def test_da_doi_trong_ky_khong_xin_lan_hai(pg):  # noqa: F811
    doi = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, ly_do) values ('%s', %s, '%s', '%s', 'co_hoi_2'); "
           % (TD, ms("q1"), G["dD"], G["CF"]))
    assert len(dv(pg, vong1(*CO_BAN) + doi, DK % (TD, "false"))[0].split(",")) == 4


def test_hoc_sinh_ngung_hoat_dong_khong_du_dieu_kien(pg):  # noqa: F811
    tat = "update public.membership set status = 'left' where id = %s; " % ms("q1")
    assert len(dv(pg, vong1(*CO_BAN) + tat, DK % (TD, "false"))[0].split(",")) == 4


@pytest.mark.parametrize("ly_do", ["nhan_loi_moi", "tra_cho", "vang", "vong_2", "co_hoi_2"])
def test_placement_change_nhan_moi_ly_do(pg, ly_do):  # noqa: F811
    ghi = ("insert into public.placement_change (term_id, membership_id, day_id, club_id, ly_do) values ('%s', %s, '%s', null, '%s'); "
           % (TD, ms("q1"), G["dD"], ly_do))
    assert dv(pg, vong1(*CO_BAN) + ghi, "select count(*) from public.placement_change;") == ["1"]


def test_khao_sat_khong_doi_dieu_kien_va_cho_du(pg):  # noqa: F811
    """Không đọc khao_sat_tuan3: thêm câu trả lời 'không chọn lại' không đổi ai đủ điều kiện, chỗ dư hay danh sách chọn được."""
    ks = ("insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai) select '%s', org_id, %s, '%s', 1, false "
          "from public.term where id = '%s'; " % (TD, ms("q1"), G["LD"], TD))
    sql = (DK % (TD, "false") + " select string_agg(concat_ws(':', club_id, con_lai), ',' order by club_id) from app.vong2_chi_tieu_doi('%s');" % TD
           + " select string_agg(club_id::text, ',' order by club_id) from app.vong2_clb_chon_duoc_doi('%s', %s, '%s');" % (TD, ms("q1"), G["dD"]))
    out = dv(pg, vong1(*CO_BAN), sql + " " + ks + sql)
    assert out[:3] == out[3:] and out[0], out


# ------------------------------------------------------------------ L2: học sinh nộp danh sách doi_clb
CUA_TOI = "select public.vong2_cua_toi('%s', 'doi_clb')::text;" % TD


def gui(clubs, day="dD"):
    arr = "array[%s]::uuid[]" % ", ".join("'%s'" % G[c] for c in clubs)
    return "select public.gui_nguyen_vong_vong2('%s', '%s', %s, 'doi_clb')::text;" % (TD, G[day], arr)


def diem(hs, so):
    return ("insert into public.score (challenge_id, membership_id, final_score, source) values ('%s', %s, %d, 'manual'); " % (CH_CS, ms(hs), so))


def test_hoc_sinh_thay_clb_mo_khong_thay_so_cho(pg):  # noqa: F811
    pre = vong1(*CO_BAN) + ar("a1", mo_sql())
    kq = chay(pg, "q1", pre, CUA_TOI)[0]
    d = kq["data"]
    assert kq["ok"] and d["dang_mo"] is True and d["pham_vi"] == "doi_clb" and len(d["ngay"]) == 1
    n = d["ngay"][0]
    assert n["clb_hien_tai"]["name"] == "LD" and {c["name"] for c in n["clb"]} == {"CE", "CF", "FD"}   # không có LD (đang học), CS (chưa thi)
    assert all(set(c) == {"id", "name", "type"} for c in n["clb"])                                       # không lộ số chỗ


def test_clb_tuyen_chon_chi_hien_khi_da_thi_va_dat(pg):  # noqa: F811
    pre = vong1(*CO_BAN) + ar("a1", mo_sql())
    ten = lambda kq: {c["name"] for c in kq["data"]["ngay"][0]["clb"]}  # noqa: E731
    assert "CS" not in ten(chay(pg, "q1", pre + diem("q1", 4), CUA_TOI)[0])
    assert "CS" in ten(chay(pg, "q1", pre + diem("q1", 5), CUA_TOI)[0])


def test_clb_con_nguoi_cho_khong_hien(pg):  # noqa: F811
    rows = CO_BAN[:3] + (dong("q2", "CE", 2, cho=[("CF", 1, 1)]),) + CO_BAN[4:]
    kq = chay(pg, "q1", vong1(*rows) + ar("a1", mo_sql()), CUA_TOI)[0]
    assert {c["name"] for c in kq["data"]["ngay"][0]["clb"]} == {"CE", "FD"}


def test_nop_danh_sach_khong_gioi_han_5(pg):  # noqa: F811
    extra = "".join("insert into public.club (term_id, day_id, name, type, capacity, approved, created_by) values ('%s', '%s', 'X%d', 'LIMITED', 2, true, '%s'); "
                    % (TD, G["dD"], i, U["a1"]) for i in range(4))
    pre = vong1(*CO_BAN) + extra + ar("a1", mo_sql())
    sql = ("select public.gui_nguyen_vong_vong2('%s', '%s', array(select id from public.club where term_id = '%s' and name in ('CE','CF','FD','X0','X1','X2','X3') "
           "order by name), 'doi_clb')::text; select count(*) from public.round2_preference where pham_vi = 'doi_clb';" % (TD, G["dD"], TD))
    kq, n = chay(pg, "q1", pre, sql)
    assert kq["ok"] and n == "7", kq


@pytest.mark.parametrize("clubs", [["LD"], ["CS"], ["CE", "CE"]])
def test_nop_clb_khong_hop_le(pg, clubs):  # noqa: F811
    kq = chay(pg, "q1", vong1(*CO_BAN) + ar("a1", mo_sql()), gui(clubs))[0]
    assert _ma(kq) in ("vong_2_clb_khong_hop_le", "du_lieu_sai")


def test_em_chua_co_cho_khong_nop_doi_clb(pg):  # noqa: F811
    assert _ma(chay(pg, "q4", vong1(*CO_BAN) + ar("a1", mo_sql()), gui(["CE"]))[0]) == "khong_du_quyen"


def test_nop_sau_khi_dong_bi_tu_choi(pg):  # noqa: F811
    pre = vong1(*CO_BAN) + ar("a1", mo_sql()) + ar("a1", "public.dong_vong_2('%s', 'doi_clb')" % TD)
    assert _ma(chay(pg, "q1", pre, gui(["CE"]))[0]) == "vong_2_da_dong"


def test_nop_rieng_tung_pham_vi(pg):  # noqa: F811
    """Danh sách doi_clb không chạm danh sách chua_co_cho và ngược lại; BS2 không thấy dòng doi_clb."""
    pre = vong1(*CO_BAN) + ar("a1", mo_sql())
    out = chay(pg, "q1", pre, gui(["CE", "FD"]), "select public.vong2_cua_toi('%s')::text;" % TD,
               "select string_agg(pham_vi || rank, ',' order by rank) from public.round2_preference;")
    assert out[0]["ok"] and out[1]["data"] is None and out[2] == "doi_clb1,doi_clb2", out


def test_rls_doi_clb_khong_doc_danh_sach_nguoi_khac(pg):  # noqa: F811
    pre = vong1(*CO_BAN) + ar("a1", mo_sql()) + ar("q1", gui(["CE"])[7:-7])
    sql = "select count(*) from public.round2_preference;"
    out = {a: chay(pg, a, pre, sql)[0] for a in ("q1", "q2", "s1", "c1", "a1", "a2")}
    assert out == {"q1": "1", "q2": "0", "s1": "0", "c1": "0", "a1": "1", "a2": "0"}, out


def test_dau_van_tay_bs2_khong_doi_khi_co_doi_clb(pg):  # noqa: F811
    sql = "select app.dau_van_tay_vong2('%s');" % TD
    rc, out, err = pg.psql("begin; %s %s %s %s %s rollback;" % (vong1(*CO_BAN), sql, ar("a1", mo_sql()), ar("q1", gui(["CE"])[7:-7]), sql))
    assert rc == 0, err
    a, b = out.splitlines()
    assert a == b and len(a) == 64


# ------------------------------------------------------------------ L3: đầu vào động cơ, ghi lần xếp doi_clb
DONG_ADMIN = ar("a1", "public.dong_vong_2('%s', 'doi_clb')" % TD)
SEED = "(select seed from public.term_lottery where term_id = '%s')" % TD
DVT = "(public.vong2_dau_vao('%s', '%s', 'doi_clb') -> 'data' ->> 'dau_van_tay')" % (TD, U["a1"])
DU_DK = ("s1", "s2", "q1", "q2", "q3")       # CO_BAN: em đang có chỗ


def san(*nop, cho_vang="false", tran="null", truoc="", rows=CO_BAN):
    """Vòng 1 + mở doi_clb + các em nộp danh sách [(em, [CLB...])] + đóng cửa."""
    pre = vong1(*rows) + truoc + ar("a1", mo_sql(cho_vang=cho_vang, tran=tran))
    for hs, ds in nop:
        pre += ar(hs, gui(ds)[7:-7])
    return pre + DONG_ADMIN


def kq_dong(hs, club=None, rank=None, chan=False, lottery=None):
    so = lottery if lottery is not None else (["s1", "s2"] + HS).index(hs) + 1
    return ("jsonb_build_object('membership_id', %s, 'day_id', '%s', 'club_id', %s::uuid, 'rank', %s, 'tier', 'regular', 'round', 1, "
            "'lottery_no', %d, 'reason', '', 'lines', '[]'::jsonb, 'chan', %s)"
            % (ms(hs), G["dD"], "null" if club is None else "'%s'" % G[club], "null" if rank is None else rank, so, "true" if chan else "false"))


def ghi(*dong_kq, seed=SEED, dvt=DVT, khac=()):
    """Dòng cho đủ 5 em đủ điều kiện: em có trong `dong_kq` theo đó, em khác ở lại (club null)."""
    co = {d[0] for d in dong_kq}
    rows = [kq_dong(*d) for d in dong_kq] + [kq_dong(h) for h in DU_DK if h not in co and h not in khac]
    return ("select public.ghi_vong_2('%s', '%s', %s, '%s', '%s', jsonb_build_array(%s), %s, 'doi_clb')::text;"
            % (TD, U["a1"], seed, "2" * 64, "a" * 64, ", ".join(rows), dvt))


def sv(pg, pre, *cau):  # noqa: F811
    return [json.loads(x) if x[:1] in "{[" else x for x in dv(pg, pre, " ".join(cau))]


DAU_VAO = "select public.vong2_dau_vao('%s', '%s', 'doi_clb')::text;" % (TD, U["a1"])


def test_dau_vao_doi_clb(pg):  # noqa: F811
    d = sv(pg, san(("q1", ["CE", "FD"])), DAU_VAO)[0]["data"]
    assert d["pham_vi"] == "doi_clb" and len(d["du_dieu_kien"]) == 5 and len(d["nguyen_vong"]) == 2 and len(d["dau_van_tay"]) == 64
    ct = {x["club_id"]: x for x in d["chi_tieu"]}
    assert ct[G["FD"]]["con_lai"] is None and ct[G["CE"]]["con_lai"] == 1 and ct[G["LD"]]["dang_giu"] == 2
    assert sorted(x["club_id"] for x in d["du_dieu_kien"]) == sorted([G["LD"], G["LD"], G["CE"], G["CE"], G["FD"]])


def test_dau_vao_chi_khi_da_dong(pg):  # noqa: F811
    pre = vong1(*CO_BAN) + ar("a1", mo_sql())
    assert _ma(sv(pg, pre, DAU_VAO)[0]) == "vong_2_chua_dong"


def test_dau_vao_bs2_mac_dinh_khong_doi(pg):  # noqa: F811
    assert _ma(sv(pg, san(), "select public.vong2_dau_vao('%s', '%s')::text;" % (TD, U["a1"]))[0]) == "sai_giai_doan_vong_2"


def test_ghi_doi_clb_tao_lan_xep(pg):  # noqa: F811
    kq, pv, run = sv(pg, san(("q1", ["CE", "FD"])), ghi(("q1", "CE", 1)),
                     "select string_agg(coalesce(pham_vi, '-'), ',' order by vong) from public.allocation_run;",
                     "select (run_id = (select id from public.allocation_run where vong = 2))::text from public.round2_window where pham_vi = 'doi_clb';")
    assert kq["ok"] and kq["data"]["stats"]["da_xep"] == 1 and kq["data"]["stats"]["so_xin"] == 1 and kq["data"]["stats"]["bi_chan"] == 0, kq
    assert pv == "-,doi_clb" and run == "true"


def test_ghi_vao_clb_tu_do_khong_gioi_han(pg):  # noqa: F811
    kq = sv(pg, san(("q1", ["FD"]), ("s1", ["FD"]), ("q2", ["FD"])), ghi(("q1", "FD", 1), ("s1", "FD", 1), ("q2", "FD", 1)))[0]
    assert kq["ok"] and kq["data"]["stats"]["da_xep"] == 3, kq


@pytest.mark.parametrize("dong_kq, ma", [
    ((("q1", "CF", 1),), "du_lieu_sai"),                 # CF không có trong danh sách của q1
    ((("q1", "CE", 2),), "du_lieu_sai"),                 # sai hạng
    ((("q1", "CE", None),), "du_lieu_sai"),              # có CLB mà không có hạng
    ((("q1", "CE", 1, True),), "du_lieu_sai"),           # dòng bị chặn mà vẫn có CLB
    ((("q1", "CE", 1, False, 99),), "vong_2_stb_lech"),  # số bốc thăm khác vòng 1
])
def test_ghi_tu_choi_dong_sai(pg, dong_kq, ma):  # noqa: F811
    assert _ma(sv(pg, san(("q1", ["CE", "FD"])), ghi(*dong_kq))[0]) == ma


def test_ghi_thieu_em_du_dieu_kien_bi_tu_choi(pg):  # noqa: F811
    assert _ma(sv(pg, san(("q1", ["CE"])), ghi(("q1", "CE", 1), khac=("s1",)))[0]) == "du_lieu_sai"


def test_ghi_khong_vuot_cho_du(pg):  # noqa: F811
    """CE còn 1 chỗ dư (3 - s2, q2): hai em cùng vào là vượt."""
    kq = sv(pg, san(("q1", ["CE"]), ("q3", ["CE"])), ghi(("q1", "CE", 1), ("q3", "CE", 1)))[0]
    assert _ma(kq) == "vong_2_vuot_cho"


def test_ghi_khong_vao_clb_con_nguoi_cho(pg):  # noqa: F811
    """CF mở lúc q1 nộp; sau đó q2 được ghi là người chờ CF -> dữ liệu đổi; ghi lại với đầu vào mới thì CF đã đóng."""
    rows = CO_BAN[:3] + (dong("q2", "CE", 2, cho=[("CF", 1, 1)]),) + CO_BAN[4:]
    pre = san(rows=rows)
    them = ("insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank, pham_vi) select '%s', org_id, %s, '%s', '%s', 1, "
            "'doi_clb' from public.term where id = '%s'; " % (TD, ms("q1"), G["dD"], G["CF"], TD))
    assert _ma(sv(pg, pre + them, ghi(("q1", "CF", 1)))[0]) == "vong_2_vuot_cho"


def test_ghi_tuyen_chon_chi_em_dat(pg):  # noqa: F811
    nop = ("insert into public.round2_preference (term_id, org_id, membership_id, day_id, club_id, rank, pham_vi) select '%s', org_id, %s, '%s', '%s', 1, "
           "'doi_clb' from public.term where id = '%s'; " % (TD, ms("q1"), G["dD"], G["CS"], TD))
    assert _ma(sv(pg, san() + diem("q1", 4) + nop, ghi(("q1", "CS", 1)))[0]) == "vong_2_clb_khong_hop_le"
    assert sv(pg, san() + diem("q1", 6) + nop, ghi(("q1", "CS", 1)))[0]["ok"]


def test_ghi_tran_roi_clb(pg):  # noqa: F811
    nop = (("s1", ["FD"]), ("q1", ["FD"]))
    assert _ma(sv(pg, san(*nop, tran="1"), ghi(("s1", "FD", 1), ("q1", "FD", 1)))[0]) == "vong_2_vuot_tran_roi"
    kq = sv(pg, san(*nop, tran="1"), ghi(("s1", "FD", 1), ("q1", None, None, True)))[0]
    assert kq["ok"] and kq["data"]["stats"]["bi_chan"] == 1 and kq["data"]["stats"]["da_xep"] == 1, kq


def test_ghi_min_members(pg):  # noqa: F811
    toi_thieu = "update public.club set min_members = 2 where id = '%s'; " % G["LD"]
    assert _ma(sv(pg, san(("q1", ["FD"]), truoc=toi_thieu), ghi(("q1", "FD", 1)))[0]) == "vong_2_vuot_tran_roi"


def test_ghi_du_lieu_doi_sau_khi_doc(pg):  # noqa: F811
    doi = "update public.club set capacity = 4 where id = '%s'; " % G["CE"]
    sql = "select %s; %s %s" % (DVT, doi, ghi(("q1", "CE", 1), dvt="(select %s)" % DVT).replace(DVT, "'%s'" % ("0" * 64)))
    assert _ma(sv(pg, san(("q1", ["CE"])), sql)[-1]) == "du_lieu_da_doi"


def test_ghi_bs2_khong_nhan_dong_doi_clb(pg):  # noqa: F811
    """ghi_vong_2 mặc định (chua_co_cho) không thấy cửa doi_clb."""
    sql = ("select public.ghi_vong_2('%s', '%s', %s, '%s', '%s', jsonb_build_array(%s), %s)::text;"
           % (TD, U["a1"], SEED, "2" * 64, "a" * 64, kq_dong("q1"), DVT))
    assert _ma(sv(pg, san(("q1", ["CE"])), sql)[0]) == "sai_giai_doan_vong_2"


def test_tong_quan_doi_clb(pg):  # noqa: F811
    d = chay(pg, "a1", san(("q1", ["CE"])), "select public.vong2_tong_quan('%s', 'doi_clb')::text;" % TD)[0]["data"]
    assert d["cua"]["trang_thai"] == "dong" and d["hoc_sinh"] == 5 and d["da_nop"] == 1 and d["moc"]["dong"]
    ld = [c for c in d["clb"] if c["name"] == "LD"][0]
    assert ld["con_lai"] == 3 and ld["dang_giu"] == 2
    assert _ma(chay(pg, "s1", san(), "select public.vong2_tong_quan('%s', 'doi_clb')::text;" % TD)[0]) == "khong_du_quyen"


# ------------------------------------------------------------------ L4: công bố
RUN = "(select run_id from public.round2_window where term_id = '%s' and pham_vi = 'doi_clb')" % TD
CONG_BO = "select public.cong_bo_vong_2(%s)::text;" % RUN


def xep(*dong_kq, **kw):
    """SQL (quyền chủ): ghi một lần xếp doi_clb như máy chủ (service_role)."""
    return "set local role service_role; do $x$ begin perform %s; end $x$; reset role; " % ghi(*dong_kq, **kw)[7:-7]


HIEN_TAI = ("select string_agg(right(membership_id::text, 6) || ':' || coalesce(right(club_id::text, 4), '-'), ',' order by membership_id) "
            "from app.cho_hien_tai('%s');" % TD)


def test_cong_bo_doi_clb_chi_nguoi_doi_doi_cho(pg):  # noqa: F811
    pre = san(("q1", ["CE"]), ("s1", ["FD"])) + xep(("q1", "CE", 1), ("s1", "FD", 1))
    rc, out, err = pg.psql("begin; %s %s %s %s %s rollback;" % (pre, HIEN_TAI, ar("a1", CONG_BO[7:-7]), HIEN_TAI,
                                                               "select string_agg(ly_do, ',') from public.placement_change;"))
    assert rc == 0, err
    truoc, sau, ly_do = out.splitlines()
    doi = {x.split(":")[0] for x in set(truoc.split(",")) ^ set(sau.split(","))}
    assert len(doi) == 2 and ly_do == "co_hoi_2,co_hoi_2", (truoc, sau)        # chỉ q1 và s1 đổi chỗ, không ai khác
    assert sau.count(G["CE"][-4:]) == truoc.count(G["CE"][-4:]) + 1


def test_cong_bo_ghi_cua_va_ket_qua_hoc_sinh(pg):  # noqa: F811
    pre = san(("q1", ["CE"])) + xep(("q1", "CE", 1))
    kq = chay(pg, "a1", pre, CONG_BO, "select trang_thai from public.round2_window where pham_vi = 'doi_clb';")
    assert kq[0]["ok"] and kq[0]["data"]["da_xep"] == 1 and kq[1] == "cong_bo", kq
    out = chay(pg, "q1", pre + ar("a1", CONG_BO[7:-7]), "select public.vong2_ket_qua_cua_toi('%s', 'doi_clb')::text;" % TD,
               "select public.vong2_cua_toi('%s', 'doi_clb')::text;" % TD)
    assert out[0]["data"][0]["club_id"] == G["CE"] and out[0]["data"][0]["club_name"] == "CE"
    assert out[1]["data"]["da_doi"] is True and out[1]["data"]["ngay"] == []
    assert chay(pg, "q2", pre + ar("a1", CONG_BO[7:-7]), "select public.vong2_ket_qua_cua_toi('%s', 'doi_clb')::text;" % TD)[0]["data"] == []


def test_cong_bo_bao_hoc_sinh_giao_vien_phu_huynh(pg):  # noqa: F811
    """s1 rời LD (giáo viên c1) sang FD; phụ huynh p1 đã xác minh của s1 được báo; q2 xin mà ở lại cũng được báo."""
    pre = san(("s1", ["FD"]), ("q2", ["CF"])) + xep(("s1", "FD", 1))
    out = dv(pg, pre + ar("a1", CONG_BO[7:-7]),
             "select string_agg(n.kind || ':' || coalesce(n.payload ->> 'da_doi', n.payload ->> 'so_em', '-'), ',' order by n.kind, n.payload::text) "
             "from public.notification n where n.kind like 'co_hoi_2_%%' and n.kind <> 'co_hoi_2_mo';")
    assert out == ["co_hoi_2_con:-,co_hoi_2_ket_qua:false,co_hoi_2_ket_qua:true,co_hoi_2_roi_clb:1"], out


def test_cong_bo_huy_loi_moi_mo_cua_nguoi_doi(pg):  # noqa: F811
    pre = san(("q3", ["CE"])) + xep(("q3", "CE", 1))
    pre_moi = moi("q3", "CF")
    out = dv(pg, vong1(*CO_BAN) + pre_moi + pre[len(vong1(*CO_BAN)):] + ar("a1", CONG_BO[7:-7]),
             "select string_agg(trang_thai, ',') from public.seat_offer where membership_id = %s;" % ms("q3"))
    assert out == ["huy"], out


def test_cho_trong_moi_ngay_nguoi_cho_va_nguoi_doi_khong_duoc_moi_nua(pg):  # noqa: F811
    """LD đầy (2 chỗ: s1, q1). q3 (FD) chờ LD; q1 (LD, hạng 2) chờ CF hạng 1. q1 đổi sang CE: chỗ LD mời ngay q3;
    q1 đã đổi thì không còn là ứng viên của CF (bịt lỗ hạng: hạng mới 1 vẫn 'tệ hơn' không áp dụng, loại hẳn)."""
    rows = (dong("s1", "LD", 1), dong("s2", "CE", 1), dong("q1", "LD", 2, cho=[("CF", 1, 1)]), dong("q2", "CE", 1),
            dong("q3", "FD", 2, cho=[("LD", 1, 1)]))
    hep = "update public.club set capacity = 2 where id = '%s'; " % G["LD"]
    pre = san(("q1", ["CE"]), rows=rows, truoc=hep) + xep(("q1", "CE", 1), khac=("q4",))
    sql = ("select count(*) from app.c6_ung_vien('%s') where membership_id = %s; %s "
           "select count(*) from app.c6_ung_vien('%s') where membership_id = %s; "
           "select string_agg(right(club_id::text, 4), ',') from public.seat_offer where membership_id = %s and trang_thai = 'cho';"
           % (G["CF"], ms("q1"), ar("a1", CONG_BO[7:-7]), G["CF"], ms("q1"), ms("q3")))
    assert dv(pg, pre, sql) == ["1", "0", G["LD"][-4:]]


@pytest.mark.parametrize("ngay", [22])
def test_cong_bo_sau_khi_khao_sat_mo_bi_tu_choi(pg, ngay):  # noqa: F811
    som = ("insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after, at) select org_id, null, 'chuyen_giai_doan', "
           "'term', id, '{\"phase\":\"ALLOCATED\"}', '{\"phase\":\"PUBLISHED\"}', now() - interval '%d days' from public.term where id = '%s'; " % (ngay, TD))
    pre = san(("q1", ["CE"])) + xep(("q1", "CE", 1)) + som
    assert _ma(chay(pg, "a1", pre, CONG_BO)[0]) == "vong_2_ngoai_cua_so"


def test_cong_bo_du_lieu_doi_bi_tu_choi(pg):  # noqa: F811
    pre = san(("q1", ["CE"])) + xep(("q1", "CE", 1)) + "update public.club set capacity = 4 where id = '%s'; " % G["CE"]
    assert _ma(chay(pg, "a1", pre, CONG_BO)[0]) == "du_lieu_da_doi"


def test_cong_bo_hai_lan_va_xin_lan_hai(pg):  # noqa: F811
    pre = san(("q1", ["CE"])) + xep(("q1", "CE", 1))
    a, b = chay(pg, "a1", pre, CONG_BO, CONG_BO)
    assert a["ok"] and _ma(b) == "vong_2_da_cong_bo"
    assert _ma(chay(pg, "a1", pre + ar("a1", CONG_BO[7:-7]), MO)[0]) == "vong_2_da_cong_bo"
    assert len(dv(pg, pre + ar("a1", CONG_BO[7:-7]), DK % (TD, "false"))[0].split(",")) == 4    # q1 không còn đủ điều kiện


@pytest.mark.parametrize("actor", ["s1", "q1", "c1", "a2"])
def test_cong_bo_chi_admin(pg, actor):  # noqa: F811
    pre = san(("q1", ["CE"])) + xep(("q1", "CE", 1))
    assert _ma(chay(pg, actor, pre, CONG_BO)[0]) == "khong_du_quyen"


def test_cong_bo_khong_phai_lan_moi_nhat(pg):  # noqa: F811
    pre = san(("q1", ["CE"])) + xep(("q1", "CE", 1)) + xep()
    cu = "(select id from public.allocation_run where pham_vi = 'doi_clb' and id <> %s)" % RUN
    assert _ma(chay(pg, "a1", pre, "select public.cong_bo_vong_2(%s)::text;" % cu)[0]) == "khong_phai_lan_moi_nhat"
