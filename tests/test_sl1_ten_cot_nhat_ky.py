"""SL1: moi ten cot va moi khoa ma nhat ky co the ghi deu co ten doc duoc o messages/{vi,en}.json (`nhatKy.cot`).

Ten lay tu CSDL that sau khi chay het migration, nen them cot hoac them ham ghi nhat ky ma quen dat ten thi test nay do.
Dung fixture `pg` cua test_w2_rls (nen Neon).
"""

import json
import os
import re

from test_w2_rls import pg  # noqa: F401

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _ten_cot(ngon_ngu):
    with open(os.path.join(ROOT, "web", "messages", ngon_ngu + ".json"), encoding="utf-8") as f:
        return json.load(f)["nhatKy"]["cot"]


def _tach_doi_so(s, i):
    """Cac doi so cap mot cua loi goi ham ma dau ngoac mo nam o s[i]."""
    ra, sau, dau, trong_chu = [], 0, i + 1, False
    for j in range(i, len(s)):
        c = s[j]
        if c == "'":
            trong_chu = not trong_chu
        if trong_chu:
            continue
        if c == "(":
            sau += 1
        elif c == ")":
            sau -= 1
            if sau == 0:
                return ra + [s[dau:j].strip()]
        elif c == "," and sau == 1:
            ra.append(s[dau:j].strip())
            dau = j + 1
    raise AssertionError("thieu ngoac dong: " + s[i:i + 80])


def _khoa_trong_ham(than):
    """Khoa cua moi jsonb_build_object nam trong mot cau `insert into public.audit_log`."""
    khoa = set()
    for m in re.finditer(r"insert into public\.audit_log\b", than):
        cau = than[m.start():than.index(";", m.start())]
        for g in re.finditer(r"jsonb_build_object\(", cau):
            doi = _tach_doi_so(cau, g.end() - 1)
            khoa |= {d.strip("'") for d in doi[::2] if d.startswith("'")}
    return khoa


def test_tach_doi_so():
    s = "f('a', g(1, 2), 'b', case when x then 'c, d' end)"
    assert _tach_doi_so(s, 1) == ["'a'", "g(1, 2)", "'b'", "case when x then 'c, d' end"]


def test_moi_cot_va_khoa_deu_co_ten(pg):  # noqa: F811
    rc, cot, err = pg.psql(
        "select string_agg(distinct a.attname, ' ') from pg_trigger t join pg_proc p on p.oid = t.tgfoid "
        "join pg_attribute a on a.attrelid = t.tgrelid where not t.tgisinternal and a.attnum > 0 and not a.attisdropped "
        "and p.prosrc ~ 'insert into public.audit_log' and p.prosrc ~ 'to_jsonb\\((old|new)\\)';")
    assert rc == 0, err
    rc, than, err = pg.psql("select string_agg(prosrc, E'\\n;\\n') from pg_proc where prosrc ~ 'insert into public.audit_log';")
    assert rc == 0, err
    # `lich_clb` ghi ca hang cu cua term_calendar.
    rc, lich, err = pg.psql("select string_agg(attname, ' ') from pg_attribute where attrelid = 'public.term_calendar'::regclass "
                            "and attnum > 0 and not attisdropped;")
    assert rc == 0, err
    can = set(cot.split()) | set(lich.split()) | _khoa_trong_ham(than)
    assert {"created_at", "student_code", "ly_do", "so_em"} <= can
    for ngon_ngu in ("vi", "en"):
        assert sorted(can - set(_ten_cot(ngon_ngu))) == [], ngon_ngu


def test_hai_ngon_ngu_cung_bo_khoa():
    assert set(_ten_cot("vi")) == set(_ten_cot("en"))
