# -*- coding: utf-8 -*-
"""SUA-BS2 (web): migration 20261221070000_sua_bs2_vong2_ds_du_dieu_kien.sql.

V1  Danh sách vòng 2 cũ của em KHÔNG còn đủ điều kiện (nộp danh sách rồi nhận lời mời danh sách chờ C6) không vào động cơ:
    vong2_dau_vao và dấu vân tay chỉ lấy danh sách của (em, buổi) trong app.vong2_du_dieu_kien. Trước: danh sách cũ giành chỗ
    trống, rồi bị bỏ khi ghi (em không đủ điều kiện), nên chỗ bị phí và em xếp sau (đủ điều kiện) không có chỗ.
V2  cong_bo_vong_2 lấy khoá tư vấn dọn lời mời của học kỳ TRƯỚC (như tra_loi_loi_moi), rồi term, cửa vòng 2, membership, CLB.
    Trước: giữ term FOR UPDATE và đợi CLB mà tra_loi_loi_moi đang giữ; tra_loi_loi_moi lại cần khoá KEY SHARE trên term (khoá
    ngoại của placement_change) -> bế tắc 40P01. Thử bằng hai kết nối psql thật, cả hai thứ tự.

Fixture (học kỳ TD của O1, buổi dD): vòng 1 s1 giữ LD (sức chứa 1); s2 và s4 không có chỗ; s2 đứng số 1 danh sách chờ LD (hạng 1)
và LE (hạng 2). CLB LE2 (giới hạn, 1 chỗ). Admin mở vòng 2, s2 và s4 cùng nộp [LE2]. s1 trả chỗ -> s2 được mời vào LD.
Dữ liệu MÔ PHỎNG.
"""
import importlib.util
import json
import os
import threading
import time

import pytest

from test_c1_phan_bo import MS, _dong, _ma, _rows  # noqa: F401
from test_sua_f1_c6 import _huy_du_lieu  # noqa: F401
from test_w2_rls import U, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TD, LD, DD = G["TD"], G["LD"], G["dD"]
LE2 = "00000000-0000-0000-0000-0000000000e2"
S = lambda hs: MS % U[hs]  # noqa: E731
LOTTERY = {"s1": 7, "s2": 5, "s4": 9}


def _ar(user, stmt):
    """Câu `perform` chạy với vai authenticated + uid của `user`, rồi trả lại quyền chủ."""
    return ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); perform %s; end $$; reset role; "
            % (U[user], stmt))


def _vong1():
    rows = _rows(_dong("s1", lottery=LOTTERY["s1"]), _dong("s2", club=None, rank=None, lottery=LOTTERY["s2"]),
                 _dong("s4", club=None, rank=None, lottery=LOTTERY["s4"]))
    body = ("perform public.lay_hat_giong('%s', '%s'); perform public.ghi_lan_xep('%s', '%s', "
            "(select seed from public.term_lottery where term_id = '%s'), '%s', '%s', %s);"
            % (TD, U["a1"], TD, U["a1"], TD, "1" * 64, "a" * 64, rows))
    return ("set local role service_role; do $x$ begin " + body + " end $x$; reset role; "
            "update public.allocation_run set chosen_at = now(); "
            "update public.club set capacity = 1 where id = '%(LD)s'; "
            "update public.allocation_result set lines = jsonb_build_array("
            "jsonb_build_object('club_id', '%(LD)s', 'rank', 1, 'outcome', 'waitlist', 'waitlist_pos', 1), "
            "jsonb_build_object('club_id', '%(LE2)s', 'rank', 2, 'outcome', 'waitlist', 'waitlist_pos', 1)) where membership_id = %(s2)s; "
            "insert into public.club (id, term_id, day_id, name, type, capacity, approved, created_by) values "
            "('%(LE2)s', '%(TD)s', '%(DD)s', 'LE2', 'LIMITED', 1, true, '%(a1)s'); "
            "update public.term set phase = 'PUBLISHED' where id = '%(TD)s'; "
            % dict(LD=LD, LE2=LE2, TD=TD, DD=DD, a1=U["a1"], s2=S("s2")))


LOI_MOI = "(select id from public.seat_offer where membership_id = %s and club_id = '%s')" % (S("s2"), LD)
NHAN = "public.tra_loi_loi_moi(%s, true)" % LOI_MOI


def _san(nhan=False, dong=True):
    """Vòng 1, mở vòng 2, s2 + s4 nộp [LE2], s1 trả chỗ (s2 được mời vào LD); tuỳ chọn s2 nhận lời mời; admin đóng cửa."""
    pre = (_vong1() + _ar("a1", "public.mo_vong_2('%s')" % TD)
           + _ar("s2", "public.gui_nguyen_vong_vong2('%s', '%s', array['%s']::uuid[])" % (TD, DD, LE2))
           + _ar("s4", "public.gui_nguyen_vong_vong2('%s', '%s', array['%s']::uuid[])" % (TD, DD, LE2))
           + _ar("s1", "public.tra_cho('%s', '%s')" % (TD, DD)))
    if nhan:
        pre += _ar("s2", NHAN)
    if dong:
        pre += _ar("a1", "public.dong_vong_2('%s')" % TD)
    return pre


DAU_VAO = "select public.vong2_dau_vao('%s', '%s')::text;" % (TD, U["a1"])
DVT = "(public.vong2_dau_vao('%s', '%s') -> 'data' ->> 'dau_van_tay')" % (TD, U["a1"])
DS_THO = ("select coalesce(jsonb_agg(jsonb_build_object('membership_id', membership_id, 'day_id', day_id, 'club_id', club_id, "
          "'rank', rank) order by membership_id), '[]')::text from public.round2_preference where term_id = '%s';" % TD)
MS_ID = "select id::text from public.membership where user_id = '%s' and role = 'student';"
CHO = ("select coalesce((select h.club_id::text from app.cho_hien_tai('%s') h where h.membership_id = %%s and h.day_id = '%s'), '-');"
       % (TD, DD))
GHI_S4 = ("public.ghi_vong_2('%s', '%s', (select seed from public.term_lottery where term_id = '%s'), '%s', '%s', %s, %s)"
          % (TD, U["a1"], TD, "2" * 64, "a" * 64, _rows(_dong("s4", club=None, rank=1, lottery=LOTTERY["s4"]).replace(
              "'club_id', null::uuid", "'club_id', '%s'::uuid" % LE2)), DVT))
CONG_BO = "public.cong_bo_vong_2((select id from public.allocation_run where vong = 2 order by created_at desc limit 1))"


def _chay_sql(pg, pre, body):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s rollback;" % (pre, body))
    assert rc == 0, err
    return [json.loads(x) if x[:1] in "{[" else x for x in out.splitlines()]


@pytest.fixture(scope="module")
def chay():
    spec = importlib.util.spec_from_file_location("sua_bs2_chay", os.path.join(GOC, "web", "api", "phan_bo", "chay.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def _dau_vao_dong_co(ms, ds, con_lai):
    """Dựng đầu vào động cơ như web/src/lib/phan_bo/vong2_dau_vao.ts::dungNguonVong2: CÙNG tập học sinh, CLB giới hạn còn chỗ với
    sức chứa = chỗ còn lại, CLB tự do giữ nguyên, nguyện vọng = danh sách `ds` (đã lọc hay chưa lọc)."""
    def clb(ma, cap, loai="Giới hạn"):
        return {"ma": ma, "ten": ma, "buoi": "T2", "loai": loai, "chiTieu": cap, "diemSan": None, "phong": "P" + ma, "sucChuaPhong": 30}
    ten = {LE2: "LE2"}
    cac_clb = [clb(ten[c], n) for c, n in con_lai.items() if n > 0 and c in ten] + [clb("F", None, "Tự do")]
    hoc_sinh = []
    for hs, m in sorted(ms.items()):
        nv = [{"clb": ten[v["club_id"]], "thi": False, "diem": None, "huyChuong": None}
              for v in sorted((v for v in ds if v["membership_id"] == m), key=lambda v: v["rank"])]
        hoc_sinh.append({"ma": hs.upper(), "hoTen": hs, "lop": "10A", "nv": nv})
    return {"dinhDang": 1, "buoi": ["T2"], "clb": cac_clb, "hocSinh": hoc_sinh}


def _vao_le2(chay, du_lieu, seed):
    r = chay.xep(du_lieu, seed)
    assert r["ok"], r
    return sorted(x[0] for x in r["data"]["rows"] if x[2] == "LE2")


# ------------------------------------------------------------------ V1
def test_V1_ds_cu_cua_em_da_nhan_loi_moi_khong_vao_dau_vao(pg):  # noqa: F811
    kq, tho, s2, s4 = _chay_sql(pg, _san(nhan=True), "set local role service_role; " + DAU_VAO + "reset role; " + DS_THO
                                + MS_ID % U["s2"] + MS_ID % U["s4"])
    d = kq["data"]
    assert kq["ok"], kq
    assert d["du_dieu_kien"] == [{"membership_id": s4, "day_id": DD}]
    assert {v["membership_id"] for v in tho} == {s2, s4}                      # danh sách cũ của s2 vẫn còn trong bảng (không xoá)
    assert [v["membership_id"] for v in d["nguyen_vong"]] == [s4]             # ... nhưng không vào động cơ
    assert {c["club_id"]: c["con_lai"] for c in d["chi_tieu"]} == {LD: 0, LE2: 1}


def test_V1_dau_van_tay_khong_doi_theo_ds_cua_em_khong_du_dieu_kien(pg):  # noqa: F811
    """Danh sách của em không đủ điều kiện có nộp lại hay không, dấu vân tay vòng 2 vẫn vậy (nó không vào động cơ)."""
    dvt = "select app.dau_van_tay_vong2('%s');" % TD
    xoa = "delete from public.round2_preference where membership_id = %s; " % S("s2")
    a, b = _chay_sql(pg, _san(nhan=True), dvt + xoa + dvt)
    assert a == b and len(a) == 64
    c, d = _chay_sql(pg, _san(nhan=True), dvt + "delete from public.round2_preference where membership_id = %s; " % S("s4") + dvt)
    assert c != d                                                             # danh sách của em đủ điều kiện thì có tính


def test_V1_em_xep_sau_du_dieu_kien_duoc_cho_ma_ds_cu_tung_chiem(pg, chay):  # noqa: F811
    """Đầu cuối: đầu vào lấy từ CSDL, chạy động cơ kiosk thật. Chọn hạt giống mà s2 (đã nhận LD) đứng trước s4: với danh sách
    chưa lọc (như trước khi sửa) LE2 về tay s2 rồi bị bỏ khi ghi, s4 trắng tay; với đầu vào đã lọc, s4 có LE2. Rồi ghi + công bố."""
    kq, tho, s1, s2, s4 = _chay_sql(pg, _san(nhan=True), "set local role service_role; " + DAU_VAO + "reset role; " + DS_THO
                                    + MS_ID % U["s1"] + MS_ID % U["s2"] + MS_ID % U["s4"])
    d = kq["data"]
    ms = {"s1": s1, "s2": s2, "s4": s4}
    con_lai = {c["club_id"]: c["con_lai"] for c in d["chi_tieu"]}
    cu = _dau_vao_dong_co(ms, tho, con_lai)
    moi = _dau_vao_dong_co(ms, d["nguyen_vong"], con_lai)
    seed = next((sd for sd in range(1, 400) if _vao_le2(chay, cu, sd) == ["S2"]), None)
    assert seed is not None, "không tìm được hạt giống để s2 đứng trước s4"
    assert _vao_le2(chay, cu, seed) == ["S2"]                                 # lỗi cũ: chỗ duy nhất về tay em đã có LD
    assert _vao_le2(chay, moi, seed) == ["S4"]                                # sau sửa: em xếp sau, đủ điều kiện, có chỗ
    # SQL: ghi + công bố đúng một chỗ cho s4; s2 vẫn chỉ giữ LD
    out = _chay_sql(pg, _san(nhan=True), "set local role service_role; select (%s)::text; reset role; " % GHI_S4
                    + "set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $$; "
                    % U["a1"] + "select (%s)::text; reset role; " % CONG_BO + CHO % S("s4") + CHO % S("s2")
                    + "select count(*) from public.placement_change where ly_do = 'vong_2';")
    assert out[0]["ok"] and out[1]["ok"], out
    assert out[2:] == [LE2, LD, "1"]


# ------------------------------------------------------------------ V2: hai kết nối thật
def _don(pg):  # noqa: F811
    rc, _, err = pg.psql(
        "set session_replication_role = replica; delete from public.round2_preference; delete from public.round2_window; "
        "delete from public.club where id = '%s';" % LE2)
    assert rc == 0, err
    _huy_du_lieu(pg)


def _cam(pg, pre):  # noqa: F811
    rc, _, err = pg.psql("begin; %s commit;" % pre)
    assert rc == 0, err


def _tx(hs, goi):
    return ("begin; set local role authenticated; do $x$ begin perform set_config('request.jwt.claim.sub', '%s', true); end $x$; "
            "select (%s)::text; commit;" % (U[hs], goi))


def _ba_luong(pg, viec):  # noqa: F811
    """viec: [(khoá, sql, trễ giây)]. Mỗi việc một kết nối psql thật; trả {khoá: (rc, out, err)}."""
    ket = {}

    def chay_mot(k, sql, tre):
        time.sleep(tre)
        ket[k] = pg.psql(sql)

    th = [threading.Thread(target=chay_mot, args=v) for v in viec]
    [t.start() for t in th]
    [t.join() for t in th]
    return ket


@pytest.mark.parametrize("thu_tu", ["nhan_truoc", "cong_bo_truoc"])
def test_V2_cong_bo_va_nhan_loi_moi_cung_luc_khong_be_tac_khong_hai_cho(pg, thu_tu):  # noqa: F811
    """Lần xếp vòng 2 (s4 -> LE2) đã ghi khi s2 đang có lời mời LD mở; admin công bố đúng lúc s2 nhận lời mời.

    nhan_truoc: kết nối giữ dòng lời mời 2 giây để tra_loi_loi_moi dừng SAU khi đã khoá membership + LD + LE2 (danh sách chờ của
    s2), rồi công bố chen vào. Cách cũ: công bố giữ term, đợi LE2; nhận lời mời cần KEY SHARE trên term -> 40P01.
    cong_bo_truoc: kết nối giữ LE2 2 giây để công bố dừng khi đã khoá term + membership; nhận lời mời chen vào.
    """
    _don(pg)
    _cam(pg, _san() + "set local role service_role; select (%s)::text; reset role;" % GHI_S4)
    if thu_tu == "nhan_truoc":
        giu = "begin; select 1 from public.seat_offer where id = %s for update; select pg_sleep(2); commit;" % LOI_MOI
    else:
        giu = "begin; select 1 from public.club where id = '%s' for update; select pg_sleep(2); commit;" % LE2
    dau, sau = (("s2", NHAN), ("a1", CONG_BO)) if thu_tu == "nhan_truoc" else (("a1", CONG_BO), ("s2", NHAN))
    ket = _ba_luong(pg, [("giu", giu, 0), ("dau", _tx(*dau), 0.4), ("sau", _tx(*sau), 1.0)])
    for k in ("giu", "dau", "sau"):
        assert ket[k][0] == 0, (thu_tu, k, ket[k][2])                         # không ai bị huỷ vì bế tắc
    kq = {dau[0]: json.loads(ket["dau"][1].splitlines()[-1]), sau[0]: json.loads(ket["sau"][1].splitlines()[-1])}
    assert kq["s2"]["ok"], kq                                                 # s2 nhận LD
    assert kq["a1"]["ok"], kq                                                 # đầu vào vòng 2 không đổi: công bố được
    rc, out, err = pg.psql(CHO % S("s2") + CHO % S("s4")
                           + "select string_agg(ly_do, ',' order by ly_do) from public.placement_change where membership_id = %s; "
                           % S("s2")
                           + "select count(*) from app.cho_hien_tai('%s') h where h.club_id = '%s'; " % (TD, LE2)
                           + "select count(*) from app.cho_hien_tai('%s') h where h.club_id = '%s'; " % (TD, LD))
    assert rc == 0, err
    assert out.splitlines() == [LD, LE2, "nhan_loi_moi", "1", "1"], out       # mỗi em một chỗ, không CLB nào quá sức chứa
    _don(pg)
