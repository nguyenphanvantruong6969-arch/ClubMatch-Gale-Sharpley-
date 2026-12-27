"""AV1 (ASVS 1.5.3, 15.3.2): các hàm Python của web đọc JSON chặt và không đi theo chuyển hướng."""
import importlib.util
from pathlib import Path

import pytest

API = Path(__file__).resolve().parents[1] / "web" / "api"


def _nap(ten, tep):
    s = importlib.util.spec_from_file_location(ten, API / tep)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


MODULE = [_nap("av1_xuat", "so_nhap/xuat.py"), _nap("av1_run", "engine/run.py")]


@pytest.mark.parametrize("m", MODULE, ids=["xuat", "run"])
def test_khoa_lap_va_so_khong_hop_le_bi_tu_choi(m):
    assert m.doc_json(b'{"a": {"b": 1.5}, "c": [null, "NaN"]}') == {"a": {"b": 1.5}, "c": [None, "NaN"]}
    for tho in ['{"a":1,"a":2}', '{"x":{"a":1,"a":1}}', '{"a":NaN}', '{"a":-Infinity}', "[Infinity]"]:
        with pytest.raises(ValueError):
            m.doc_json(tho)


@pytest.mark.parametrize("m", MODULE, ids=["xuat", "run"])
def test_khong_di_theo_chuyen_huong(m):
    assert m._KhongChuyenHuong().redirect_request(None, None, 302, "", {}, "https://evil.test") is None


def test_moi_than_yeu_cau_doc_qua_doc_json():
    for tep in API.glob("*/*.py"):
        if tep.parent.name == "_dong_co":
            continue
        s = tep.read_text(encoding="utf-8")
        assert "json.loads(self.rfile" not in s and "json.loads(tho or" not in s, tep
        assert "urllib.request.urlopen" not in s, tep
