# -*- coding: utf-8 -*-
"""C6 (web): hàm động cơ trên Vercel báo lỗi BẤT NGỜ sang PostHog, chỉ loại lỗi + khung ngăn xếp, không thông điệp."""

import importlib.util
import json
import os

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUN_PY = os.path.join(GOC, "web", "api", "engine", "run.py")
KHOA = "phc_" + "b" * 43


def _run():
    spec = importlib.util.spec_from_file_location("run_c6", RUN_PY)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


class _Gia:
    def __init__(self):
        self.yeu_cau = []

    def __call__(self, yc, timeout):
        self.yeu_cau.append((yc, timeout))

        class _Tra:
            def close(self):
                pass
        return _Tra()


def _loi():
    try:
        raise ValueError("Nguyễn Văn A, lớp 10A1")
    except ValueError as e:
        return e


def test_khong_cau_hinh_thi_khong_gui():
    run, gia = _run(), _Gia()
    assert run.bao_loi(_loi(), env={}, gui=gia) is False
    assert run.bao_loi(_loi(), env={"NEXT_PUBLIC_POSTHOG_KEY": KHOA, "NEXT_PUBLIC_POSTHOG_HOST": "http://x"}, gui=gia) is False
    assert run.bao_loi(_loi(), env={"NEXT_PUBLIC_POSTHOG_KEY": "sai", "NEXT_PUBLIC_POSTHOG_HOST": "https://x"}, gui=gia) is False
    assert gia.yeu_cau == []


def test_gui_loai_loi_va_khung_khong_thong_diep():
    run, gia = _run(), _Gia()
    env = {"NEXT_PUBLIC_POSTHOG_KEY": KHOA, "NEXT_PUBLIC_POSTHOG_HOST": "https://eu.i.posthog.com/", "VERCEL_ENV": "preview"}
    assert run.bao_loi(_loi(), env=env, gui=gia) is True
    yc, timeout = gia.yeu_cau[0]
    assert yc.full_url == "https://eu.i.posthog.com/i/v0/e/" and yc.get_method() == "POST" and timeout == 3
    than = yc.data.decode("utf-8")
    assert "Nguyễn" not in than and "10A1" not in than
    sk = json.loads(than)
    assert sk["event"] == "$exception" and sk["api_key"] == KHOA and sk["distinct_id"] == "dong-co"
    p = sk["properties"]
    assert p["$process_person_profile"] is False and p["environment"] == "preview"
    ex = p["$exception_list"][0]
    assert ex["type"] == "ValueError" and ex["value"] == ""
    assert ex["stacktrace"]["frames"][-1]["function"] == "_loi"


def test_gui_hong_khong_che_loi_goc():
    run = _run()

    def hong(yc, timeout):
        raise OSError("mạng")
    env = {"NEXT_PUBLIC_POSTHOG_KEY": KHOA, "NEXT_PUBLIC_POSTHOG_HOST": "https://eu.i.posthog.com"}
    assert run.bao_loi(_loi(), env=env, gui=hong) is False


def test_chi_dung_thu_vien_chuan():
    """Vercel Python không cài thêm gói cho việc báo lỗi: run.py chỉ nhập thư viện chuẩn."""
    import ast
    import sys
    cay = ast.parse(open(RUN_PY, encoding="utf-8").read())
    ten = {a.name.split(".")[0] for n in ast.walk(cay) if isinstance(n, ast.Import) for a in n.names}
    ten |= {n.module.split(".")[0] for n in ast.walk(cay) if isinstance(n, ast.ImportFrom) and n.module}
    assert ten - set(sys.stdlib_module_names) == {"api"}
