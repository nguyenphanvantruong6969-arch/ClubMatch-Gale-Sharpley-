"""Bất biến của CLAUDE.md chuyển thành test (mục TL1): máy bắt thay cho chữ.

BB2  compute_club_priority không nhận / không đọc thứ hạng nguyện vọng hay kết quả lần trước.
BB3  không gọi hash() trong mã sản phẩm (bốc thăm dùng crc32).
BB4  run_history chỉ ghi thêm: TRIGGER chặn UPDATE / DELETE ở tầng CSDL.
BB7  hợp đồng cột CSV: dòng tiêu đề các tệp mẫu không đổi lặng lẽ.
"""
import ast
import csv
import os
import sqlite3

import pytest

import rbda_priority_pipeline as rp

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BO_QUA = {".git", ".venv", ".venv_build", "build", "dist", "node_modules", "__pycache__",
          "tests", "tests_stress", "du_lieu_test", "docs", ".claude", ".github"}


def _tep_san_pham():
    for thu_muc, con, tep in os.walk(GOC):
        con[:] = [c for c in con if c not in BO_QUA and not c.startswith(".")]
        for t in tep:
            if t.endswith(".py"):
                yield os.path.join(thu_muc, t)


# ------------------------------------------------------------------ BB2
def _ham(ten):
    with open(rp.__file__, encoding="utf-8") as f:
        cay = ast.parse(f.read())
    return next(n for n in cay.body if isinstance(n, ast.FunctionDef) and n.name == ten)


def test_bb2_chu_ky_compute_club_priority_dung_bon_tham_so():
    ham = _ham("compute_club_priority")
    assert [a.arg for a in ham.args.args] == [
        "club_id", "applicants_for_club", "tested_scores_for_club", "stb_lottery"]
    assert not ham.args.kwonlyargs and ham.args.vararg is None and ham.args.kwarg is None


def test_bb2_than_ham_khong_doc_nguyen_vong_hay_ket_qua_cu():
    ham = _ham("compute_club_priority")
    than = ast.Module(body=ham.body[1:], type_ignores=[])          # bỏ docstring
    ten = {n.id for n in ast.walk(than) if isinstance(n, ast.Name)}
    ten |= {n.attr for n in ast.walk(than) if isinstance(n, ast.Attribute)}
    chuoi = {n.value for n in ast.walk(than) if isinstance(n, ast.Constant) and isinstance(n.value, str)}
    cam = ("pref", "rank", "nguyen_vong", "match_results", "run_history", "ket_qua")
    lo = sorted(x for x in ten | chuoi if any(c in x.lower() for c in cam))
    assert not lo, "compute_club_priority đọc thứ có mùi thứ hạng/kết quả cũ: %s" % lo


# ------------------------------------------------------------------ BB3
def test_bb3_ma_san_pham_khong_goi_hash():
    goi = []
    for duong in _tep_san_pham():
        with open(duong, encoding="utf-8") as f:
            cay = ast.parse(f.read(), duong)
        for n in ast.walk(cay):
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "hash":
                goi.append("%s:%d" % (os.path.relpath(duong, GOC), n.lineno))
    assert not goi, "hash() đổi theo PYTHONHASHSEED; dùng zlib.crc32: %s" % goi


# ------------------------------------------------------------------ BB4
@pytest.fixture
def csdl(tmp_path):
    duong = str(tmp_path / "app.db")
    rp.init_db(duong)
    c = sqlite3.connect(duong)
    c.execute("INSERT INTO run_history (seed, run_at) VALUES (1, 'x')")
    c.commit()
    yield duong, c
    c.close()


@pytest.mark.parametrize("lenh", ["UPDATE run_history SET seed = 2", "DELETE FROM run_history"])
def test_bb4_run_history_chan_sua_xoa(csdl, lenh):
    _, c = csdl
    with pytest.raises(sqlite3.DatabaseError, match="run_history"):
        c.execute(lenh)
    assert c.execute("SELECT seed FROM run_history").fetchall() == [(1,)]


def test_bb4_trigger_tu_dung_lai_khi_mo_csdl_cu(csdl):
    duong, c = csdl
    c.execute("DROP TRIGGER run_history_khong_xoa")      # giả lập app.db dựng bằng bản cũ
    c.commit()
    rp.init_db(duong)
    with pytest.raises(sqlite3.DatabaseError):
        c.execute("DELETE FROM run_history")


# ------------------------------------------------------------------ BB7
# Đổi hợp đồng cột chỉ khi mục cho phép: khi đó sửa bảng này CÙNG commit, ghi mã mục vào CHANGELOG.
TIEU_DE_MAU = {
    "01_chon_club_thi_dang_rong.csv": "student_id,name,test_club_1,score_1,test_club_2,score_2,test_club_3,score_3,test_club_4,score_4",
    "02_chon_club_thi_dang_dai.csv": "student_id,name,club_id,score",
    "03_nguyen_vong_dang_rong.csv": "student_id,name,pref_1,pref_2,pref_3",
    "04_nguyen_vong_dang_dai.csv": "student_id,name,club_id,rank",
    "05_danh_sach_club.csv": "club_id,name,capacity,reserve_capacity,reserve_group",
    "06_danh_sach_club_nhieu_buoi.csv": "club_id,name,capacity,reserve_capacity,reserve_group,buoi",
    "07_chon_club_thi_nhieu_buoi.csv": "student_id,name,reserve_group,class_id,test_club_1,score_1,test_club_2,score_2",
    "08_nguyen_vong_nhieu_buoi.csv": "student_id,name,reserve_group,class_id,thu_2_pref_1,thu_2_pref_2,thu_4_pref_1,thu_4_pref_2,thu_6_pref_1,thu_6_pref_2,thu_2_wp_1,thu_2_wp_2,thu_4_wp_1,thu_4_wp_2,thu_6_wp_1,thu_6_wp_2",
}


def test_bb7_tieu_de_csv_mau_khong_doi():
    thu_muc = os.path.join(GOC, "mau_csv")
    co = sorted(t for t in os.listdir(thu_muc) if t.endswith(".csv"))
    assert co == sorted(TIEU_DE_MAU)
    for ten, mong in TIEU_DE_MAU.items():
        with open(os.path.join(thu_muc, ten), encoding="utf-8-sig", newline="") as f:
            assert ",".join(next(csv.reader(f))) == mong, ten


# ------------------------------------------------------------------ BB2 (hành vi)
# Ablation TL1 (2026-12-09): một worker cài "ưu tiên NV1" bằng hàm BỌC quanh thứ tự ưu tiên, không đụng
# compute_club_priority -> hai test AST ở trên vẫn xanh. Test này kiểm HÀNH VI: đổi thứ tự nguyện vọng của
# mọi em (giữ nguyên tập CLB em xét) thì thứ hạng ưu tiên NỀN của mọi CLB phải y hệt, với MỌI tuỳ chọn.
# Thêm tham số mới cho run_rbda => phải khai nó vào THAM_SO_MAU kèm giá trị bật, nếu không test đỏ.
def _mau_tier(students, _clubs):
    return {s: i % 3 for i, s in enumerate(sorted(students))}


def _mau_wharton(students, clubs):
    return {c: {s: (i * 7 + j) % 50 for i, s in enumerate(sorted(students))} for j, c in enumerate(sorted(clubs))}


THAM_SO_GOC = ("students", "clubs", "tested_scores", "applicants", "preferences", "stb_lottery",
               "is_reserve_eligible_fn", "max_rounds")
THAM_SO_MAU = {
    "tier_rank": _mau_tier,
    "bo_qua_du_tru": lambda s, c: True,
    "diem_wharton": _mau_wharton,
}


def _bo_du_lieu(seed):
    import random
    rng = random.Random(seed)
    clubs = {f"C{j}": {"capacity": rng.randint(2, 6), "reserve_capacity": rng.randint(0, 2),
                       "reserve_group": rng.choice([None, "g"])} for j in range(5)}
    sids = [f"S{i}" for i in range(40)]
    thu_tu = sids[:]
    rng.shuffle(thu_tu)
    stb = {s: k + 1 for k, s in enumerate(thu_tu)}
    students = {s: {"stb": stb[s], "reserve_group": rng.choice([None, "g"])} for s in sids}
    prefs = {s: rng.sample(sorted(clubs), rng.randint(2, 5)) for s in sids}
    applicants = {c: [s for s in sids if c in prefs[s]] for c in clubs}
    scores = {c: {s: float(rng.randint(0, 3)) for s in applicants[c] if rng.random() < .7} for c in clubs}
    dao = {s: rng.sample(v, len(v)) for s, v in prefs.items()}
    return students, clubs, scores, applicants, prefs, dao, stb


def test_bb2_moi_tham_so_cua_run_rbda_da_khai():
    import inspect
    la = [p for p in inspect.signature(rp.run_rbda).parameters if p not in THAM_SO_GOC and p not in THAM_SO_MAU]
    assert not la, ("Tham số mới của run_rbda chưa khai vào THAM_SO_MAU (kèm giá trị bật) để test bất biến 2 "
                    "kiểm hành vi: %s" % la)


@pytest.mark.parametrize("bat", [None] + sorted(THAM_SO_MAU))
def test_bb2_thu_tu_uu_tien_khong_phu_thuoc_thu_hang_nguyen_vong(bat):
    for seed in range(8):
        students, clubs, scores, applicants, prefs, dao, stb = _bo_du_lieu(seed)
        el = rp.default_reserve_eligible_fn(students, clubs)
        kw = {bat: THAM_SO_MAU[bat](students, clubs)} if bat else {}
        a = rp.run_rbda(students, clubs, scores, applicants, prefs, stb, el, **kw)
        b = rp.run_rbda(students, clubs, scores, applicants, dao, stb, el, **kw)
        assert a.base_rank and a.base_rank == b.base_rank, (bat, seed)
