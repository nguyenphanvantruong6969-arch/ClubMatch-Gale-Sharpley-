# -*- coding: utf-8 -*-
"""W0 (web) — động cơ trên Vercel Python Function: bản ĐÓNG GÓI phải cho kết quả TRÙNG KHÍT với kiosk.

Bất biến 1 và 3: so từng dòng `match_results` VÀ bộ số bốc thăm (STB), 3 bộ dữ liệu × 5 seed, giữa
  (a) `web/api/engine/run.py::chay` chạy từ bản sao `web/api/_dong_co/` (một tiến trình riêng, `-I`, chỉ thấy bản sao), và
  (b) mã gốc ở thư mục gốc, chạy bằng script tham chiếu viết ngay trong test này (cùng câu SELECT với
      `.claude/skills/soat-ma/scripts/kiem_nhanh.py::_CHAY_BO`, cấu hình MẶC ĐỊNH).
Tham chiếu KHÔNG dùng run.py, nên không phải so một thứ với chính nó.
"""

import ast
import json
import os
import subprocess
import sys

import pytest

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DONG_CO = os.path.join(GOC, "web", "api", "_dong_co")
SCRIPT_GOI = os.path.join(GOC, "web", "scripts", "dong_goi_dong_co.py")
RUN_PY = os.path.join(GOC, "web", "api", "engine", "run.py")
BO = ("dqt120", "dqt800", "doiche150")
# C7: `W0_SEEDS=1,2,...` chạy nhiều seed hơn (ví dụ 20 seed trước khi chuyển sang Neon); CI giữ 5 seed mặc định.
SEEDS = tuple(int(x) for x in os.environ["W0_SEEDS"].split(",")) if os.environ.get("W0_SEEDS") else (1, 7, 42, 99, 12345)

# Chạy trong tiến trình riêng, thư mục lạ: chỉ thấy bản sao đóng gói (chứng minh bản sao ĐỦ module).
_CHAY_WEB = r'''
import json, os, sys
dong_co, bo, seeds = sys.argv[1], sys.argv[2].split(","), [int(x) for x in sys.argv[3].split(",")]
os.environ["W0_DONG_CO_DIR"] = dong_co
sys.path.insert(0, os.path.join(dong_co, os.pardir, "engine"))
import run
kq = {}
for b in bo:
    for s in seeds:
        r = run.chay(b, s)
        d = r["data"] or {}
        kq["%s|%d" % (b, s)] = {"ok": r["ok"], "errors": r["errors"], "match_results": d.get("rows"),
                                "stb": d.get("stb"), "sha256": d.get("sha256"),
                                "runs_in_history": d.get("runs_in_history")}
print(json.dumps(kq, sort_keys=True))
'''

# Tham chiếu: mã gốc, đúng câu SELECT của _CHAY_BO, cấu hình mặc định (web chạy mặc định, không tắt Wharton).
_CHAY_GOC = r'''
import json, os, sys, tempfile, base64
goc, bo, seeds = sys.argv[1], sys.argv[2].split(","), [int(x) for x in sys.argv[3].split(",")]
sys.path[:0] = [goc]
os.chdir(goc)
import api as api_mod
TEP = {"dqt120": "SO_NHAP_DQT_120HS_HOP_LE.xlsx", "dqt800": "SO_NHAP_DQT_800HS_HOP_LE.xlsx",
       "doiche150": "SO_NHAP_DOI_CHE_DO_150HS.xlsx"}
kq = {}
for b in bo:
    for s in seeds:
        with tempfile.TemporaryDirectory() as tam:
            a = api_mod.PipelineAPI(os.path.join(tam, "app.db"))
            with open(os.path.join(goc, "du_lieu_test", TEP[b]), "rb") as f:
                assert a.import_so_nhap(base64.b64encode(f.read()).decode())["ok"]
            r = a.run_pipeline(seed=s)
            with a._ket_noi_doc() as cur:
                mr = [list(x) for x in cur.execute(
                    "SELECT student_id, buoi, club_id, matched_tier, rank_in_student_pref, round_num "
                    "FROM match_results ORDER BY student_id, buoi")]
                stb = [list(x) for x in cur.execute(
                    "SELECT student_id, stb_number FROM students ORDER BY student_id")]
            kq["%s|%d" % (b, s)] = {"ok": r["ok"], "match_results": mr, "stb": stb}
print(json.dumps(kq, sort_keys=True))
'''


def _chay(ma, *args):
    r = subprocess.run([sys.executable, "-I", "-B", "-c", ma, *args], capture_output=True, text=True,
                       encoding="utf-8", cwd=os.path.dirname(GOC))
    assert r.returncode == 0, r.stderr[-1500:]
    return json.loads(r.stdout)


@pytest.fixture(autouse=True)
def _khong_de_lai_dong_co_tren_sys_path():
    """Test chạy chung tiến trình với bộ kiosk: bản sao đóng gói không được che module gốc của test khác."""
    truoc = list(sys.path)
    yield
    sys.path[:] = [p for p in sys.path if os.path.abspath(p) != os.path.abspath(DONG_CO) or p in truoc]


@pytest.fixture(scope="module")
def goi():
    r = subprocess.run([sys.executable, "-B", SCRIPT_GOI], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                       text=True, encoding="utf-8", errors="replace")
    assert r.returncode == 0, r.stdout[-1500:]
    return r


@pytest.fixture(scope="module")
def web(goi):
    return _chay(_CHAY_WEB, DONG_CO, ",".join(BO), ",".join(map(str, SEEDS)))


@pytest.fixture(scope="module")
def goc(goi):
    return _chay(_CHAY_GOC, GOC, ",".join(BO), ",".join(map(str, SEEDS)))


def test_trung_khit_tung_dong_va_so_boc_tham(web, goc):
    assert sorted(web) == sorted(goc) and len(web) == len(BO) * len(SEEDS)
    for khoa in sorted(goc):
        assert web[khoa]["ok"] and goc[khoa]["ok"], khoa
        assert web[khoa]["match_results"], khoa            # không so rỗng với rỗng
        assert web[khoa]["match_results"] == goc[khoa]["match_results"], khoa
        assert web[khoa]["stb"] == goc[khoa]["stb"], khoa
        assert any(x[1] is not None for x in web[khoa]["stb"]), khoa


def test_seed_khac_cho_so_boc_tham_khac(web):
    """Chặn so «trùng» vì cả hai bên cùng bỏ qua seed."""
    assert web["dqt120|1"]["stb"] != web["dqt120|7"]["stb"]
    assert web["dqt120|1"]["sha256"] != web["dqt120|7"]["sha256"]


def test_moi_lan_chay_them_dung_mot_dong_run_history(web):
    # Mỗi lần chạy dựng workspace tạm mới (không dùng chung CSDL), nên run_history có đúng 1 dòng.
    assert {v["runs_in_history"] for v in web.values()} == {1}


def test_ten_dong_goi_bang_import_khong_go_tay(goi):
    """Danh sách module do dò import: có đủ mô-đun lõi, không có mã giao diện kiosk."""
    ds = sorted(f[:-3] for f in os.listdir(DONG_CO) if f.endswith(".py"))
    assert {"api", "rbda_priority_pipeline", "so_nhap", "i18n_errors", "cau_hinh_ws"} <= set(ds)
    assert not {"main", "browser_host", "tao_logo", "tao_bao_cao_docx"} & set(ds)
    r = subprocess.run([sys.executable, SCRIPT_GOI, "--liet-ke"], capture_output=True, text=True, encoding="utf-8")
    assert r.stdout.split() == ds


def test_dong_goi_chay_lai_giong_het(goi):
    def anh():
        return {os.path.relpath(os.path.join(d, f), DONG_CO): os.path.getsize(os.path.join(d, f))
                for d, _, fs in os.walk(DONG_CO) for f in fs if "__pycache__" not in d}
    truoc = anh()
    subprocess.run([sys.executable, SCRIPT_GOI], check=True, capture_output=True)
    assert anh() == truoc


def _nap_run():
    import importlib.util
    spec = importlib.util.spec_from_file_location("w0_run", RUN_PY)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@pytest.mark.parametrize("ten", ["../etc/passwd", "/etc/passwd", "dqt120/../dqt800", "khong_co", "", None, 7,
                                 "DQT120", "dqt120.xlsx"])
def test_ten_bo_khong_hop_le_bi_tu_choi(ten, goi):
    m = _nap_run()
    kq = m.chay(ten, 1)
    assert kq["ok"] is False and kq["data"] is None
    assert kq["errors"] and kq["errors"][0]["code"] == "tep_khong_hop_le"


@pytest.mark.parametrize("seed", [True, -1, 1.5, "1", None, 2 ** 31])
def test_seed_khong_hop_le_bi_tu_choi(seed, goi):
    kq = _nap_run().chay("dqt120", seed)
    assert kq["ok"] is False and kq["errors"][0]["code"] == "dk_chot_seed_sai"


def test_ma_loi_co_trong_i18n_errors():
    import i18n_errors
    with open(RUN_PY, encoding="utf-8") as f:
        cay = ast.parse(f.read())
    ma = {n.args[0].value for n in ast.walk(cay)
          if isinstance(n, ast.Call) and getattr(n.func, "id", "") == "_loi" and n.args
          and isinstance(n.args[0], ast.Constant)}
    assert ma, "run.py không dùng _loi?"
    assert ma <= set(i18n_errors.MESSAGES), ma - set(i18n_errors.MESSAGES)


def test_chi_ghi_duoi_tmp_va_don_sach(tmp_path, goi):
    m = _nap_run()
    goc_tam = tmp_path / "w0"
    goc_tam.mkdir()
    kq = m.chay("dqt120", 3, thu_muc_tam=str(goc_tam))
    assert kq["ok"], kq["errors"]
    assert list(goc_tam.iterdir()) == []            # workspace tạm bị xoá sau khi chạy
    # Không có đường nào ghi ra ngoài thư mục tạm: không có tham số đường dẫn từ người gọi.
    import inspect
    assert "path" not in str(inspect.signature(m.chay)).replace("thu_muc_tam", "")


def test_handler_http_tra_ok_data_errors(goi, monkeypatch):
    import io
    monkeypatch.setenv("W0_DO_SPIKE", "1")  # GL3: cổng HTTP mặc định đóng (tests/test_gl3_cong_dong_co.py)
    m = _nap_run()

    class Gia(m.handler):
        def __init__(self, body):
            self.rfile, self.wfile = io.BytesIO(body), io.BytesIO()
            self.headers = {"Content-Length": str(len(body))}
            self.ma = None

        def send_response(self, ma, message=None):
            self.ma = ma

        def send_header(self, *a):
            pass

        def end_headers(self):
            pass

    h = Gia(json.dumps({"dataset": "dqt120", "seed": 5}).encode())
    h.do_POST()
    kq = json.loads(h.wfile.getvalue())
    assert h.ma == 200 and set(kq) == {"ok", "data", "errors"} and kq["ok"] and len(kq["data"]["sha256"]) == 64, kq
    for body in (b"khong phai json", b"[1]", json.dumps({"dataset": "../x"}).encode()):
        h = Gia(body)
        h.do_POST()
        kq = json.loads(h.wfile.getvalue())
        assert h.ma == 400 and kq["ok"] is False and kq["errors"][0]["code"] == "tep_khong_hop_le"
    h = Gia(b"")
    h.do_GET()
    assert h.ma == 405 and json.loads(h.wfile.getvalue())["ok"] is False


def _nap_script(ten):
    import importlib.util
    spec = importlib.util.spec_from_file_location(ten, os.path.join(GOC, "web", "scripts", ten + ".py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def test_do_spike_do_duoc_va_sha_khop_voi_tham_chieu(goi, goc):
    """do_spike.py đo trên bản sao; mã băm cùng dùng để so với bản triển khai phải khớp kết quả tham chiếu."""
    ds = _nap_script("do_spike")
    kq = ds.do_cuc_bo(1)
    assert set(kq["bo"]) == set(BO)
    for b, v in kq["bo"].items():
        assert v["n_rows"] > 0 and v["seconds_total_median"] > 0
        ref = goc["%s|%d" % (b, ds.SEED)]
        kieu = json.dumps({"rows": ref["match_results"], "stb": ref["stb"]}, sort_keys=True, separators=(",", ":"))
        import hashlib
        assert v["sha256"] == hashlib.sha256(kieu.encode("utf-8")).hexdigest()
    assert "reportlab" not in kq["third_party_imported"]       # đường chạy không cần reportlab
    assert 0 < kq["dong_co_mb"] < 10


def test_dong_goi_chan_module_giao_dien(monkeypatch):
    dg = _nap_script("dong_goi_dong_co")
    monkeypatch.setattr(dg, "_import_cua", lambda duong, noi_bo: {"main"} if duong.endswith("api.py") else set())
    with pytest.raises(SystemExit):
        dg.tim_module()


def test_cau_hinh_vercel_va_phien_ban_thu_vien_khop_goc():
    web = os.path.join(GOC, "web")
    with open(os.path.join(web, "vercel.json"), encoding="utf-8") as f:
        cfg = json.load(f)
    assert cfg["regions"] == ["sin1"]
    ham = cfg["functions"]["api/engine/run.py"]
    assert ham["includeFiles"] == "api/_dong_co/**" and 0 < ham["maxDuration"] <= 300
    assert "dong_goi_dong_co.py" in cfg["buildCommand"] and cfg["buildCommand"].rstrip().endswith("next build")

    def dong(tep):
        with open(tep, encoding="utf-8") as f:
            return {x.split(";")[0].strip() for x in f.read().splitlines() if x.strip() and not x.startswith("#")}
    web_req, goc_req = dong(os.path.join(web, "requirements.txt")), dong(os.path.join(GOC, "requirements.txt"))
    assert web_req and web_req <= goc_req                       # cùng phiên bản đã ghim ở gốc
    assert not any(x.lower().startswith(("pywebview", "pythonnet", "clr_loader")) for x in web_req)
