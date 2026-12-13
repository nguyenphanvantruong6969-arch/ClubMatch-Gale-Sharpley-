# -*- coding: utf-8 -*-
"""W4-L4: diem thu thach cham tren WEB di vao So nhap -> kiosk cho CUNG ket qua xep nhu khi kiosk nhan diem truc tiep (3 seed).

Duong WEB: Postgres (cac migration W4) cham cac luot lam bai -> bang `score` -> anh xa NGUOC LAI thanh JSON `dinhDang` 1
(luat giong `web/src/lib/thu_thach/diem.ts::banDoDiem` + `ghepDauVaoXuat`: co diem = da thi, khong co diem = khong thi;
diem DUOI mốc van duoc xuat nguyen so — kiosk tu ap san `diem_san`) -> `web/api/so_nhap/xuat.py` -> `import_so_nhap` -> `run_pipeline`.
Duong KIOSK: cung bo du lieu mau (dang_ky_mau.json) nap qua API dk_* voi diem nhap truc tiep (`dk_diem_dat`) -> dk_xuat_so_nhap -> ... .
Du lieu MO PHONG. Khong dong vao ma kiosk (bat bien 7). Can Postgres (khong co thi skip) va openpyxl.
"""
import base64
import copy
import json
import shutil

import pytest
from test_w2_rls import ORG1, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401
from test_w3_xuat_so_nhap import MAU, SEEDS, XUAT_PY, _chay, _dung_kiosk, ok
from test_w4_rls import _sub, du_lieu_w4  # noqa: F401

import cau_hinh_ws as ch
from api import PipelineAPI

pytest.importorskip("openpyxl")

CLB_THI = {"CLB003": "WC Toan", "CLB007": "WC Lap trinh"}          # ma trong mau -> ten CLB dung trong Postgres
SAN = {"CLB003": 5, "CLB007": 6}
N_CAU = 10


def _id(prefix, i):
    return "00000000-0000-0000-0000-%s%08x" % (prefix, i)


@pytest.fixture(scope="module")
def mau():
    with open(MAU, encoding="utf-8") as f:
        return json.load(f)


@pytest.fixture(scope="module")
def xuat_web():
    import importlib.util
    spec = importlib.util.spec_from_file_location("w4_xuat", XUAT_PY)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@pytest.fixture(scope="module")
def diem_web(pg, du_lieu_w4, mau):  # noqa: F811
    """{(ma_hoc_sinh, ma_clb): diem} do Postgres cham: moi luot lam dung `diem` / 10 cau, nen final_score = diem neu cham dung."""
    clb_id = {ma: _id("c100", i) for i, ma in enumerate(CLB_THI, 1)}
    chal_id = {ma: _id("c200", i) for i, ma in enumerate(CLB_THI, 1)}
    s = []
    for ma, ten in CLB_THI.items():
        s.append("insert into public.club (id, term_id, day_id, name, type, capacity, approved, setup_answers, created_by) values "
                 "('%s', '%s', '%s', '%s', 'SELECTIVE', 3, true, '{}', '%s');" % (clb_id[ma], G["TO"], G["d1"], ten, "%(a1)s"))
        s.append("insert into public.challenge (id, club_id, kind, title, duration_sec, per_question_sec, pass_mark, opens_at, closes_at, mix) values "
                 "('%s', '%s', 'QUIZ', 'x', 600, 60, %d, now() - interval '1 hour', now() + interval '1 day', '{\"easy\": %d}');"
                 % (chal_id[ma], clb_id[ma], SAN[ma], N_CAU))
        for k in range(N_CAU):
            qid = _id("c300", int(ma[-3:]) * 100 + k)
            s.append("insert into public.question (id, challenge_id, kind, body, difficulty, sort) values ('%s', '%s', 'mcq', "
                     "'{\"stem\": \"q%d\", \"options\": [\"a\", \"b\"]}', 'easy', %d);" % (qid, chal_id[ma], k, k))
            s.append("insert into public.question_key values ('%s', '{\"choice\": 0}');" % qid)
    n = 0
    esperado = {}
    for h in mau["hocSinh"]:
        uid = _id("c400", int(h["ma"][1:]) + 1)
        s.append("insert into auth.users (id, email) values ('%s', 'w%s@t.test');" % (uid, h["ma"]))
        s.append("insert into public.profile (user_id, full_name, dob_year) values ('%s', 'hs %s', 2008);" % (uid, h["ma"]))
        s.append("insert into public.membership (org_id, user_id, role, status, student_code) values ('%s', '%s', 'student', 'active', 'W%s');"
                 % (ORG1, uid, h["ma"]))
        for x in h["nv"]:
            if x["thi"] and x["clb"] in CLB_THI:
                n += 1
                aid = _id("c500", n)
                esperado[(h["ma"], x["clb"])] = x["diem"]
                s.append("insert into public.attempt (id, challenge_id, membership_id, deadline_at, submitted_at, question_order) "
                         "select '%s', '%s', m.id, now() + interval '1 hour', now(), "
                         "array(select id from public.question where challenge_id = '%s' order by sort) "
                         "from public.membership m where m.user_id = '%s' and m.role = 'student';" % (aid, chal_id[x["clb"]], chal_id[x["clb"]], uid))
                s.append("insert into public.answer (attempt_id, question_id, response, elapsed_ms) "
                         "select '%s', q.id, jsonb_build_object('choice', case when q.sort < %d then 0 else 1 end), 20000 "
                         "from public.question q where q.challenge_id = '%s';" % (aid, x["diem"], chal_id[x["clb"]]))
                s.append("select public.w4_cham_luot('%s');" % aid)
    s.append("select m.student_code || '|' || c.name || '|' || sc.final_score || '|' || sc.source from public.score sc "
             "join public.membership m on m.id = sc.membership_id join public.challenge x on x.id = sc.challenge_id "
             "join public.club c on c.id = x.club_id where c.name like 'WC %%' order by 1;")
    rc, out, err = pg.psql(_sub("\n".join(s), a1=du_lieu_w4["a1"]))
    assert rc == 0, err
    web = {}
    ma_clb = {v: k for k, v in CLB_THI.items()}
    for linea in out.splitlines():
        if linea.count("|") == 3 and linea.startswith("W"):
            cod, ten, diem, fuente = linea.split("|")
            assert fuente == "auto"
            web[(cod[1:], ma_clb[ten])] = int(diem)
    assert len(esperado) == n and n >= 8
    return web, esperado


def test_web_cham_dung_va_khong_thieu_ai(diem_web):
    web, esperado = diem_web
    assert web == esperado                                  # cham tren Postgres cho dung diem da dinh, ca diem duoi san


def anh_xa_diem_sang_json(mau, web):
    """Luat xuat cua web: CLB Tuyen chon co diem -> thi + diem (ke ca duoi san); khong co diem (NOT_ATTEMPTED) -> khong thi."""
    kq = copy.deepcopy(mau)
    for h in kq["hocSinh"]:
        for x in h["nv"]:
            if x["clb"] in CLB_THI:
                d = web.get((h["ma"], x["clb"]))
                x["thi"] = d is not None
                x["diem"] = d
    return kq


def test_json_web_chua_diem_duoi_san_va_khong_thi(diem_web, mau):
    web, _ = diem_web
    kq = anh_xa_diem_sang_json(mau, web)
    duoi = [(h["ma"], x["clb"], x["diem"]) for h in kq["hocSinh"] for x in h["nv"] if x["clb"] in SAN and x["thi"] and x["diem"] < SAN[x["clb"]]]
    khong_thi = [(h["ma"], x["clb"]) for h in kq["hocSinh"] for x in h["nv"] if x["clb"] in SAN and not x["thi"]]
    assert len(duoi) >= 2 and len(khong_thi) >= 2           # co ca BELOW_PASS (xuat nguyen diem) va NOT_ATTEMPTED (de trong)
    assert kq == mau                                         # diem Postgres cham == diem kiosk nhan truc tiep


@pytest.fixture(scope="module")
def kiosk(tmp_path_factory, mau):
    thu_muc = tmp_path_factory.mktemp("kiosk_w4")
    api, qt = _dung_kiosk(thu_muc, mau)
    return thu_muc, api, qt


@pytest.mark.parametrize("seed", SEEDS)
def test_diem_web_vao_so_nhap_cho_cung_match_results(diem_web, kiosk, mau, xuat_web, tmp_path, seed):
    web, _ = diem_web
    goc, _, qt = kiosk
    d_k = tmp_path / "k"
    d_k.mkdir()
    shutil.copy(goc / "app.db", d_k / "app.db")
    k = PipelineAPI(str(d_k / "app.db"))
    qk = ok(k.dk_dang_nhap("quan_tri", "", "matkhau"))["token"]
    ok(k.dk_xuat_so_nhap(qk, str(d_k / "so.xlsx")))
    ch.ghi_cau_hinh(k.db_path, {"rules": {"fa_daa": True, "wharton": True}})
    with open(d_k / "so.xlsx", "rb") as f:
        mr_k, stb_k = _chay(k, base64.b64encode(f.read()).decode("ascii"), seed)
    d_w = tmp_path / "w"
    d_w.mkdir()
    w = PipelineAPI(str(d_w / "app.db"))
    ch.ghi_cau_hinh(w.db_path, {"rules": {"fa_daa": True, "wharton": True}})
    kq = xuat_web.xuat(anh_xa_diem_sang_json(mau, web))
    assert kq["ok"], kq
    mr_w, stb_w = _chay(w, kq["data"]["so_nhap_b64"], seed)
    assert len(mr_k) >= len(mau["hocSinh"]) and mr_k == mr_w
    assert stb_k == stb_w


def test_doi_mot_diem_thi_ket_qua_xep_co_the_doi(diem_web, kiosk, mau, xuat_web, tmp_path):
    """Chan test «rong»: sua diem cua MOT em trong du lieu web thi Sổ nhập đổi (diem di vao Sổ nhập that)."""
    web, _ = diem_web
    a = xuat_web.xuat(anh_xa_diem_sang_json(mau, web))["data"]["so_nhap_b64"]
    web2 = dict(web)
    khoa = next(k for k, v in web2.items() if v < 9)
    web2[khoa] = 10
    b = xuat_web.xuat(anh_xa_diem_sang_json(mau, web2))["data"]["so_nhap_b64"]
    assert a != b
