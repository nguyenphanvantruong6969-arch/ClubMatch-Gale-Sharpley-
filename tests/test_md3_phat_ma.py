# -*- coding: utf-8 -*-
"""MD3: app.md3_ds_phat / app.md3_ghi_ma (phat ma + cap lai). Chi service_role goi; kiem nguoi goi la admin truong.

Fixture W2: a1 admin O1, a2 admin O2, s1 hoc sinh O1, x1 admin dang cho duyet O1, z1 PA. Moi lan thu: BEGIN ... ROLLBACK.
"""
import json

import pytest
from test_w2_rls import ORG1, ORG2, U, _as, pg  # noqa: F401

NAP = """
insert into public.roster_entry (id, org_id, email, full_name, class_name, student_code, vai_tro) values
  ('00000000-0000-0000-0000-0000000f0001', '%(O1)s', null, 'An', '10A1', 'HS1', 'student'),
  ('00000000-0000-0000-0000-0000000f0002', '%(O1)s', null, 'Binh', '10A1', 'HS2', 'student'),
  ('00000000-0000-0000-0000-0000000f0003', '%(O1)s', 'c@t.test', 'Cuong', '10A2', 'HS3', 'student'),
  ('00000000-0000-0000-0000-0000000f0004', '%(O1)s', null, 'Co Dung', null, 'GV1', 'teacher'),
  ('00000000-0000-0000-0000-0000000f0009', '%(O2)s', null, 'Truong khac', '10A1', 'HS1', 'student');
""" % dict(O1=ORG1, O2=ORG2)
R = ["00000000-0000-0000-0000-0000000f000%d" % i for i in (1, 2, 3, 4)]
R_O2 = "00000000-0000-0000-0000-0000000f0009"


def _bam(i):
    return "\\\\x" + ("%02x" % i) * 32


def _ds(actor, che_do, lop=None, ma=None, org=ORG1):
    return "app.md3_ds_phat('%s', '%s', '%s', %s, %s)" % (
        org, U[actor], che_do, "'%s'" % lop if lop else "null", "'%s'" % ma if ma else "null")


def _ghi(actor, che_do, ids, base=1, org=ORG1, goi_y=None, cu="array[]::uuid[]"):
    """cu: bieu thuc SQL cho mang id ma cu can thu hoi (mac dinh rong)."""
    n = len(ids)
    goi_y = goi_y or ["AB%02d" % (base + i) for i in range(n)]
    return "app.md3_ghi_ma('%s', '%s', '%s', array[%s]::uuid[], array[%s]::bytea[], array[%s]::text[], %s, 1::smallint)" % (
        org, U[actor], che_do, ",".join("'%s'" % x for x in ids),
        ",".join("'%s'" % _bam(base + i).replace("\\\\", "\\") for i in range(n)),
        ",".join("'%s'" % g for g in goi_y), cu)


def _cu(ids):
    """Id ma dang hieu luc cua cac dong roster (nhu md3_ds_phat tra ve luc doc)."""
    return ("(select array_agg(d.id) from public.ma_dang_nhap d where d.trang_thai = 'hieu_luc' and d.roster_id in (%s))"
            % ",".join("'%s'" % x for x in ids))


def _sv(pg, body, pre=""):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s set local role service_role; %s rollback;" % (NAP, pre, body))
    assert rc == 0, err
    return out.splitlines()


def _j(line):
    return json.loads(line)


def test_ds_moi_gom_ca_giao_vien_va_khong_lan_truong_khac(pg):  # noqa: F811
    kq = _j(_sv(pg, "select %s::text;" % _ds("a1", "moi"))[0])
    assert kq["ok"]
    assert [x["ten"] for x in kq["data"]] == ["Co Dung", "An", "Binh", "Cuong"]   # giao vien truoc, roi theo lop
    assert {x["vai"] for x in kq["data"]} == {"student", "teacher"}


def test_phat_roi_ds_moi_rong(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text;" % (_ghi("a1", "moi", R), _ds("a1", "moi")))
    assert _j(out[0]) == {"ok": True, "data": {"so_ma": 4, "thu_hoi": 0}, "errors": []}
    assert _j(out[1])["data"] == []


def test_phat_trung_la_thu_lai_khong_ghi_gi(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text; reset role; select count(*) from public.ma_dang_nhap;"
                  % (_ghi("a1", "moi", R[:2]), _ghi("a1", "moi", R[1:3], base=10)))
    assert _j(out[1])["errors"][0]["code"] == "thu_lai"
    assert out[2] == "2"


def test_cap_lai_lop_thu_hoi_ma_cu(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text; select %s::text; reset role;"
                  "select trang_thai, count(*) from public.ma_dang_nhap group by 1 order by 1;"
                  "select action || ':' || (after->>'so_ma') || ':' || (after->>'thu_hoi') || ':' || actor_id "
                  "from public.audit_log where action like '%%ma_dang_nhap' order by id;"
                  % (_ghi("a1", "moi", R), _ds("a1", "lop", lop="10A1"), _ghi("a1", "lop", R[:2], base=20, cu=_cu(R[:2]))))
    ds = _j(out[1])
    assert sorted(x["ma_hs"] for x in ds["data"]) == ["HS1", "HS2"]
    assert all(x["ma_cu"] for x in ds["data"])
    assert _j(out[2])["data"] == {"so_ma": 2, "thu_hoi": 2}
    assert out[3:5] == ["da_thu_hoi|2", "hieu_luc|4"]
    assert out[5:] == ["phat_ma_dang_nhap:4:0:%s" % U["a1"], "cap_lai_ma_dang_nhap:2:2:%s" % U["a1"]]


def test_nhat_ky_tung_dong_co_nguoi_lam(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; reset role; select count(*) || ':' || count(*) filter (where actor_id = '%s') "
                  "from public.audit_log where entity = 'ma_dang_nhap';" % (_ghi("a1", "moi", R), U["a1"]))
    assert out[-1] == "4:4"


def test_bam_hai_lan_khong_thu_hoi_ma_cua_pdf_kia(pg):  # noqa: F811
    """Hai lan cap lai cung doc ma cu M; lan B ghi truoc. Lan A ghi sau -> thu_lai, ma cua B van hieu luc."""
    cu = "(select array_agg(id) from tmp_cu)"
    pre = "create temp table tmp_cu as select null::uuid as id limit 0;"
    out = _sv(pg, "select %s::text; reset role; insert into tmp_cu select d.id from public.ma_dang_nhap d "
                  "where d.roster_id = '%s'; grant select on tmp_cu to service_role; set local role service_role;"
                  "select %s::text; select %s::text; reset role;"
                  "select goi_y from public.ma_dang_nhap where roster_id = '%s' and trang_thai = 'hieu_luc';"
                  % (_ghi("a1", "moi", R[:1]), R[0], _ghi("a1", "nguoi", R[:1], base=30, goi_y=["BBBB"], cu=cu),
                     _ghi("a1", "nguoi", R[:1], base=40, goi_y=["AAAA"], cu=cu), R[0]), pre=pre)
    assert _j(out[1])["ok"] is True
    assert _j(out[2])["errors"][0]["code"] == "thu_lai"
    assert out[3] == "BBBB"


def test_moi_khong_nhan_ma_cu(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text;" % (_ghi("a1", "moi", R[:1]), _ghi("a1", "moi", R[1:2], cu=_cu(R[:1]))))
    assert _j(out[1])["errors"][0]["code"] == "du_lieu_sai"


def test_ds_moi_toi_da_2000(pg):  # noqa: F811
    nap = ("insert into public.roster_entry (org_id, full_name, student_code) "
           "select '%s', 'HS ' || g, 'M' || g from generate_series(1, 2100) g;" % ORG1)
    out = _sv(pg, "select jsonb_array_length(%s -> 'data');" % _ds("a1", "moi"), pre=nap)
    assert out == ["2000"]


def test_cap_lai_mot_nguoi(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text;" % (_ds("a1", "nguoi", ma="HS3"), _ds("a1", "nguoi", ma="KHONGCO")))
    assert [x["ten"] for x in _j(out[0])["data"]] == ["Cuong"]
    assert _j(out[1])["errors"][0]["code"] == "khong_tim_thay"


def test_nhat_ky_khong_co_ma_bam(pg):  # noqa: F811
    out = _sv(pg, "select %s::text; reset role; select count(*) from public.audit_log where after::text like '%%ma_bam%%' "
                  "or after::text like '%%\\\\x01%%';" % _ghi("a1", "moi", R))
    assert out[-1] == "0"


@pytest.mark.parametrize("actor,ma", [("s1", "khong_du_quyen"), ("x1", "khong_du_quyen"), ("a2", "khong_du_quyen"),
                                      ("z1", "khong_du_quyen")])
def test_chi_admin_dang_hoat_dong_cua_truong(pg, actor, ma):  # noqa: F811
    out = _sv(pg, "select %s::text; select %s::text;" % (_ds(actor, "moi"), _ghi(actor, "moi", R)))
    assert _j(out[0])["errors"][0]["code"] == ma
    assert _j(out[1])["errors"][0]["code"] == ma


def test_khong_ghi_ma_cho_roster_truong_khac(pg):  # noqa: F811
    out = _sv(pg, "select %s::text;" % _ghi("a1", "moi", [R_O2]))
    assert _j(out[0])["errors"][0]["code"] == "khong_tim_thay"


def test_chi_doc_thi_tu_choi(pg):  # noqa: F811
    out = _sv(pg, "select %s::text;" % _ghi("a1", "moi", R), pre="update public.app_setting set read_only = true where id;")
    assert _j(out[0])["errors"][0]["code"] == "che_do_chi_doc"


@pytest.mark.parametrize("body", [
    "app.md3_ghi_ma('%s', '%s', 'moi', array[]::uuid[], array[]::bytea[], array[]::text[], array[]::uuid[], 1::smallint)" % (ORG1, U["a1"]),
    "app.md3_ghi_ma('%s', '%s', null, array['%s']::uuid[], array['\\x%s']::bytea[], array['AB01']::text[], array[]::uuid[], 1::smallint)" % (ORG1, U["a1"], R[0], "01" * 32),
    "app.md3_ds_phat('%s', '%s', null, null, null)" % (ORG1, U["a1"]),
    "app.md3_ds_phat('%s', '%s', 'xoa', null, null)" % (ORG1, U["a1"]),
    "app.md3_ds_phat('%s', '%s', 'lop', '  ', null)" % (ORG1, U["a1"]),
])
def test_du_lieu_sai(pg, body):  # noqa: F811
    out = _sv(pg, "select %s::text;" % body)
    assert _j(out[0])["errors"][0]["code"] == "du_lieu_sai"


def test_trung_roster_trong_mang_la_du_lieu_sai(pg):  # noqa: F811
    out = _sv(pg, "select %s::text;" % _ghi("a1", "moi", [R[0], R[0]]))
    assert _j(out[0])["errors"][0]["code"] == "du_lieu_sai"


@pytest.mark.parametrize("actor", ["a1", "s1", "z1"])
def test_nguoi_dung_khong_goi_duoc(pg, actor):  # noqa: F811
    rc, _, err = _as(pg, actor, NAP, "select %s;" % _ds("a1", "moi"))
    assert rc != 0 and "permission denied" in err
    rc, _, err = _as(pg, actor, NAP, "select %s;" % _ghi("a1", "moi", R))
    assert rc != 0 and "permission denied" in err


def test_phat_800_ma_mot_lenh(pg):  # noqa: F811
    nap = ("insert into public.roster_entry (org_id, full_name, class_name, student_code) "
           "select '%s', 'HS ' || g, '10A' || (g %% 20), 'M' || g from generate_series(1, 800) g;" % ORG1)
    body = ("select (app.md3_ghi_ma('%s', '%s', 'moi', (select array_agg(id order by id) from public.roster_entry "
            "where student_code like 'M%%'), (select array_agg(decode(md5(g::text) || md5(g::text), 'hex') order by g) "
            "from generate_series(1, 800) g), (select array_agg('ZZ' || lpad((g %% 100)::text, 2, '0') order by g) "
            "from generate_series(1, 800) g), array[]::uuid[], 1::smallint) ->> 'ok');" % (ORG1, U["a1"]))
    out = _sv(pg, body, pre=nap)
    assert out == ["true"]
