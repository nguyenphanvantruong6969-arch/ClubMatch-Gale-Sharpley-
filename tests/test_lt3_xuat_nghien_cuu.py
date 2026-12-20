# -*- coding: utf-8 -*-
"""LT3 (web): migration 20261220150000_lt3_xuat_nghien_cuu.sql — bản xuất nghiên cứu đã khử định danh.

N1  Chỉ admin trường của học kỳ (và PA) xuất được; học sinh, admin trường khác, anonymous thì không.
N2  Không tên, mã HS, lớp, email, id thật hay chữ tự do (nhận xét, nội dung khiếu nại, lý do xếp) trong bản xuất.
N3  Định danh băm có muối: 16 ký tự hex, nhất quán trong một lần xuất, khác nhau giữa hai lần xuất.
N4  Gộp nhóm < 5: CLB ít người thành "nhom_nho"; khảo sát / phản hồi / khiếu nại nhóm nhỏ bị gộp hoặc bỏ.
Fixture W2 + 7 học sinh gieo thêm ở O1. Dữ liệu MÔ PHỎNG; mọi lần thử nằm trong BEGIN ... ROLLBACK.
"""
import json
import re

from test_w2_rls import ORG1, U, _as, pg  # noqa: F401

TERM = "00000000-0000-0000-0000-0000000e3001"
DAY = "00000000-0000-0000-0000-0000000e3002"
LON = "00000000-0000-0000-0000-0000000e3003"
NHO = "00000000-0000-0000-0000-0000000e3004"
RUN = "00000000-0000-0000-0000-0000000e3005"
HS = ["00000000-0000-0000-0000-0000000e31%02d" % i for i in range(7)]
MS = ["00000000-0000-0000-0000-0000000e32%02d" % i for i in range(7)]
REG = ["00000000-0000-0000-0000-0000000e33%02d" % i for i in range(7)]


def _gieo():
    dong = ["set local session_replication_role = replica;",
            "insert into public.term (id, org_id, name, phase) values ('%s', '%s', 'HK nghien cuu', 'PUBLISHED');" % (TERM, ORG1),
            "insert into public.session_day (id, term_id, label, weekday) values ('%s', '%s', 'Thu hai', 1);" % (DAY, TERM),
            "insert into public.club (id, term_id, day_id, name, type, capacity) values "
            "('%s', '%s', '%s', 'CLB Lon', 'LIMITED', 10), ('%s', '%s', '%s', 'CLB Nho Bi Mat', 'LIMITED', 3);"
            % (LON, TERM, DAY, NHO, TERM, DAY),
            "insert into public.allocation_run (id, org_id, term_id, seed, input_hash, result_hash, chosen_at) values "
            "('%s', '%s', '%s', 1, repeat('a', 64), repeat('b', 64), now());" % (RUN, ORG1, TERM)]
    for i in range(7):
        dong += [
            "insert into neon_auth.\"user\" (id, email) values ('%s', 'hs%d.bimat@t.test');" % (HS[i], i),
            "insert into public.profile (user_id, full_name) values ('%s', 'Ten That BIMAT %d');" % (HS[i], i),
            "insert into public.membership (id, org_id, user_id, role, status, student_code, class_name) values "
            "('%s', '%s', '%s', 'student', 'active', 'MAHS%d', 'LOP-BIMAT');" % (MS[i], ORG1, HS[i], i),
            "insert into public.registration (id, term_id, membership_id, status, submitted_at) values "
            "('%s', '%s', '%s', 'submitted', now());" % (REG[i], TERM, MS[i]),
            "insert into public.preference (registration_id, term_id, day_id, club_id, rank) values ('%s', '%s', '%s', '%s', 1);"
            % (REG[i], TERM, DAY, LON),
            "insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines) "
            "values ('%s', '%s', '%s', '%s', '%s', 1, 'T1', 1, %d, 'LY DO BIMAT', '[\"BIMAT\"]');" % (RUN, TERM, MS[i], DAY, LON, 100 + i),
            "insert into public.result_feedback (term_id, org_id, membership_id, hai_long, hieu, cong_bang) values "
            "('%s', '%s', '%s', 3, 2, 3);" % (TERM, ORG1, MS[i]),
            "insert into public.khao_sat_tuan3 (term_id, org_id, membership_id, club_id, hai_long, chon_lai, nhan_xet) values "
            "('%s', '%s', '%s', '%s', 4, %s, 'NHAN XET BIMAT');" % (TERM, ORG1, MS[i], LON, "true" if i % 2 else "false"),
        ]
    for i in range(2):  # chỉ 2 em chọn CLB nhỏ
        dong.append("insert into public.preference (registration_id, term_id, day_id, club_id, rank) values ('%s', '%s', '%s', '%s', 2);"
                    % (REG[i], TERM, DAY, NHO))
    for i in range(6):  # 5 khiếu nại điểm sai + 1 phiếu sai
        dong.append("insert into public.appeal (term_id, org_id, membership_id, day_id, loai, noi_dung) values "
                    "('%s', '%s', '%s', '%s', '%s', 'NOI DUNG KHIEU NAI BIMAT');" % (TERM, ORG1, MS[i], DAY, "diem_sai" if i < 5 else "phieu_sai"))
    dong.append("set local session_replication_role = origin;")
    return "\n".join(dong)


GIEO = _gieo()


def _xuat(pg, actor, lan=1):  # noqa: F811
    rc, out, err = _as(pg, actor, GIEO, " ".join(["select 'KQ:' || public.xuat_nghien_cuu('%s')::text;" % TERM] * lan))
    assert rc == 0, err
    return [json.loads(x[3:]) for x in out.splitlines() if x.startswith("KQ:")]


def test_N1_quyen(pg):  # noqa: F811
    assert _xuat(pg, "a1")[0]["ok"]
    assert _xuat(pg, "z1")[0]["ok"]
    for ai in ("a2", "s1", "c1", "p1"):
        kq = _xuat(pg, ai)[0]
        assert not kq["ok"] and kq["errors"][0]["code"] == "khong_du_quyen", ai
    rc, _, err = pg.psql("begin; set local role anonymous; select public.xuat_nghien_cuu('%s'); rollback;" % TERM)
    assert rc != 0 and "permission denied" in err


def test_N2_khong_co_dinh_danh_hay_chu_tu_do(pg):  # noqa: F811
    kq = _xuat(pg, "a1")[0]
    s = json.dumps(kq, ensure_ascii=False)
    for cam in ["BIMAT", "MAHS", "LOP-", "@t.test", "Ten That"] + MS + HS + [U["s1"], U["s2"]]:
        assert cam not in s, cam
    d = kq["data"]
    assert d["hoc_ky"]["so_hoc_sinh_nop_phieu"] == 7 and d["nguong_nhom"] == 5
    assert len(d["nguyen_vong"]) == 9 and len(d["ket_qua"]) == 7
    assert set(d["ket_qua"][0]) == {"hs", "buoi", "clb", "nv", "tang", "vong"}   # không số bốc thăm


def test_N3_bam_co_muoi_moi_lan_xuat(pg):  # noqa: F811
    k1, k2 = _xuat(pg, "a1", lan=2)
    h1 = {r["hs"] for r in k1["data"]["ket_qua"]}
    assert len(h1) == 7 and all(re.fullmatch(r"[0-9a-f]{16}", h) for h in h1)
    assert {r["hs"] for r in k1["data"]["nguyen_vong"]} == h1          # nhất quán trong một lần xuất
    assert not (h1 & {r["hs"] for r in k2["data"]["ket_qua"]})        # không nối được hai lần xuất


def test_N4_gop_nhom_nho(pg):  # noqa: F811
    d = _xuat(pg, "a1")[0]["data"]
    assert sorted(d["clb"], key=lambda c: c["nhan"]) == [{"nhan": "CLB Lon", "buoi": "Thu hai"}, {"nhan": "nhom_nho", "buoi": None}]
    assert {(r["clb"], r["buoi"]) for r in d["nguyen_vong"] if r["nv"] == 2} == {("nhom_nho", None)}
    assert {r["tang"] for r in d["ket_qua"]} == {"T1"}    # 7 em cùng tầng T1: giữ
    assert d["khao_sat"] == [{"clb": "CLB Lon", "n": 7, "hai_long_tb": 4.00, "ty_le_chon_lai": 0.43}]
    assert d["phan_hoi"]["n"] == 7
    assert d["khieu_nai"] == {"diem_sai": 5}   # "phieu_sai" (1) gộp vào "khac" rồi bị bỏ vì < 5


def test_N4_nhom_nho_khong_co_thong_ke(pg):  # noqa: F811
    it = "delete from public.khao_sat_tuan3 where membership_id in ('%s'); delete from public.result_feedback where membership_id in ('%s');" % (
        "','".join(MS[:3]), "','".join(MS[:3]))
    rc, out, err = _as(pg, "a1", GIEO + it, "select 'KQ:' || public.xuat_nghien_cuu('%s')::text;" % TERM)
    assert rc == 0, err
    d = json.loads([x for x in out.splitlines() if x.startswith("KQ:")][0][3:])["data"]
    assert d["khao_sat"] == [] and d["phan_hoi"] is None


def test_N1_ghi_nhat_ky(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", GIEO, "select public.xuat_nghien_cuu('%s'); reset role; "
                                       "select count(*) from public.audit_log where action = 'xuat_nghien_cuu' and entity_id = '%s';" % (TERM, TERM))
    assert rc == 0, err
    assert out.strip().splitlines()[-1] == "1"


def test_N4_tang_nho_gop_va_em_da_roi_truong_khong_xuat(pg):  # noqa: F811
    it = ("update public.allocation_result set tier = 'UU_TIEN_HIEM' where membership_id = '%s';"
          "update public.membership set status = 'left' where id = '%s';" % (MS[0], MS[6]))
    rc, out, err = _as(pg, "a1", GIEO + it, "select 'KQ:' || public.xuat_nghien_cuu('%s')::text;" % TERM)
    assert rc == 0, err
    d = json.loads([x for x in out.splitlines() if x.startswith("KQ:")][0][3:])["data"]
    assert {r["tang"] for r in d["ket_qua"]} == {"T1", "nhom_nho"} and "UU_TIEN_HIEM" not in out
    assert len(d["ket_qua"]) == 6 and d["hoc_ky"]["so_hoc_sinh_nop_phieu"] == 6


def test_N1_hoc_ky_khong_co_cung_loi_voi_khong_quyen(pg):  # noqa: F811
    rc, out, err = _as(pg, "a2", "", "select public.xuat_nghien_cuu('00000000-0000-0000-0000-00000000dead')::text;")
    assert rc == 0, err
    assert json.loads(out.strip())["errors"][0]["code"] == "khong_du_quyen"


def test_N2_dong_xep_theo_ma_bam_khong_theo_thu_tu_nop(pg):  # noqa: F811
    d = _xuat(pg, "a1")[0]["data"]
    hs = [r["hs"] for r in d["ket_qua"]]
    assert hs == sorted(hs)
