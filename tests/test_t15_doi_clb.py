# -*- coding: utf-8 -*-
"""T1-5 "Cơ hội thứ hai": BS2 vòng 2 phạm vi `doi_clb` (đổi CLB trên chỗ dư, danh sách chờ đi trước, ưu tiên đóng băng).

Fixture của C1/C3 (học kỳ TD, buổi dD, CLB LD giới hạn 5 chỗ, FD tự do) + 6 học sinh h1..h6 + CLB CE (giới hạn 3), CF (giới hạn 2),
CS (tuyển chọn 3, điểm đạt 5). Lần xếp vòng 1 do từng test dựng (kể cả dòng chờ C6 trong `lines`), rồi học kỳ sang MONITORING,
công bố cách đây 15 ngày (audit_log, như BS1). Mỗi lần thử nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import json

import pytest  # noqa: F401

from test_c1_phan_bo import BAT_CHI_DOC, MS, _ma  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

TD = G["TD"]
HS = ["h%d" % i for i in range(1, 7)]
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


def vong1(*rows, phase="MONITORING", ngay_cong_bo=15):
    """SQL quyền chủ: dữ liệu nền + khoá hạt giống + ghi/chọn lần xếp vòng 1 + giai đoạn + mốc công bố (audit_log)."""
    body = ("perform public.lay_hat_giong('%s', '%s'); perform public.ghi_lan_xep('%s', '%s', "
            "(select seed from public.term_lottery where term_id = '%s'), '%s', '%s', jsonb_build_array(%s));"
            % (TD, U["a1"], TD, U["a1"], TD, "1" * 64, "a" * 64, ", ".join(rows)))
    return (NEN + "set local role service_role; do $x$ begin " + body + " end $x$; reset role; "
            "update public.allocation_run set chosen_at = now() where term_id = '%s' and vong = 1; "
            "update public.term set phase = '%s' where id = '%s'; "
            "insert into public.audit_log (org_id, actor_id, action, entity, entity_id, before, after, at) "
            "select org_id, null, 'chuyen_giai_doan', 'term', id, '{\"phase\":\"ALLOCATED\"}', '{\"phase\":\"PUBLISHED\"}', "
            "now() - interval '%d days' from public.term where id = '%s'; " % (TD, phase, TD, ngay_cong_bo, TD))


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
# Vòng 1: s1, h1 ở LD; h2 ở CF (nguyện vọng 2) và đứng chờ LD (hạng 1, vị trí 1); h3 ở FD.
CO_NGUOI_CHO = (dong("s1", "LD", 1), dong("h1", "LD", 1), dong("h2", "CF", 2, cho=[("LD", 1, 1)]), dong("h3", "FD", 1))


def test_l0_chua_co_cho_dem_cho_dang_giu_cho_w1(pg):  # noqa: F811
    """L0 b (ghi nhận, không sửa): h2 đang vướng lời mời mở ở CE nên C6 (B6) cố ý để trống chỗ ở LD cho h2; phạm vi cũ
    `chua_co_cho` vẫn đếm chỗ đó là còn (5 - 2 = 3). Quy tắc 1: số của `chua_co_cho` giữ nguyên; xem "Needs Truong"."""
    pre = vong1(*CO_NGUOI_CHO) + moi("h2", "CE")
    assert dv(pg, pre, chi_tieu("LD", "vong2_chi_tieu")) == ["5,2,0,3"]


def test_doi_clb_dong_cho_dang_giu_b6(pg):  # noqa: F811
    pre = vong1(*CO_NGUOI_CHO) + moi("h2", "CE")
    assert dv(pg, pre, chi_tieu("LD")) == ["5,2,0,0"]


def test_doi_clb_dong_clb_con_nguoi_cho_du_dieu_kien(pg):  # noqa: F811
    assert dv(pg, vong1(*CO_NGUOI_CHO), chi_tieu("LD")) == ["5,2,0,0"]
    assert dv(pg, vong1(*CO_NGUOI_CHO), "select co_nguoi_cho from app.vong2_chi_tieu_doi('%s') where club_id = '%s';" % (TD, G["LD"])) == ["t"]


def test_doi_clb_mo_khi_nguoi_cho_da_tung_duoc_moi(pg):  # noqa: F811
    """Cùng vị từ với moi_cho_trong: em đã có lời mời của CLB này (dù đã từ chối) không còn là người chờ."""
    pre = vong1(*CO_NGUOI_CHO) + moi("h2", "LD", "tu_choi")
    assert dv(pg, pre, chi_tieu("LD")) == ["5,2,0,3"]


def test_doi_clb_mo_khi_nguoi_cho_da_co_cho_tot_hon(pg):  # noqa: F811
    rows = (dong("s1", "LD", 1), dong("h1", "LD", 1), dong("h2", "CF", 1, cho=[("LD", 2, 1)]))
    assert dv(pg, vong1(*rows), chi_tieu("LD")) == ["5,2,0,3"]


def test_doi_clb_tru_loi_moi_mo_nhu_bs2(pg):  # noqa: F811
    rows = (dong("s1", "LD", 1), dong("h1", "CE", 1))
    pre = vong1(*rows) + moi("h2", "CE")
    assert dv(pg, pre, chi_tieu("CE")) == ["3,1,1,1"]
    assert dv(pg, pre, chi_tieu("CE", "vong2_chi_tieu")) == ["3,1,1,1"]


def test_doi_clb_clb_tu_do_khong_gioi_han(pg):  # noqa: F811
    sql = "select concat_ws(',', loai, coalesce(con_lai::text, 'null')) from app.vong2_chi_tieu_doi('%s') where club_id = '%s';" % (TD, G["FD"])
    assert dv(pg, vong1(dong("h3", "FD", 1)), sql) == ["FREE,null"]


def test_ung_vien_c6_dung_chung_voi_moi_cho_trong(pg):  # noqa: F811
    """moi_cho_trong đọc ứng viên từ app.c6_ung_vien: h2 được mời vào chỗ trống ở LD như trước."""
    pre = vong1(*CO_NGUOI_CHO)
    out = dv(pg, pre, "select count(*) from app.c6_ung_vien('%s'); select app.moi_cho_trong('%s'); "
                      "select count(*) from public.seat_offer where club_id = '%s' and trang_thai = 'cho';" % (G["LD"], G["LD"], G["LD"]))
    assert out == ["1", "1", "1"], out
