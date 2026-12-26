# -*- coding: utf-8 -*-
"""BM4: cam kết hạt giống lúc mở cổng, lộ hạt giống sau khi công bố, gói tự kiểm chỉ cho thành viên trường.

K1  Học kỳ sang OPEN: máy chủ sinh hạt giống + muối, cam_ket = SHA-256(seed ‖ term_id ‖ muối) (tính lại bằng Python), ghi audit_log.
K2  `lay_hat_giong` dùng ĐÚNG hạt giống đã cam kết; mở lại cổng không sinh hạt giống mới.
K3  Học kỳ đã mở cổng từ trước (không có cam kết) không được cam kết muộn.
K4  Cách chọn hạt giống không đổi: biểu thức sinh trong trigger trùng biểu thức của `lay_hat_giong`.
K5  `tu_kiem_ket_qua` (ai cũng gọi được): trước công bố chỉ có cam kết; sau công bố có hạt giống + muối khớp cam kết.
K6  `ghi_goi_tu_kiem` chỉ service_role; `tai_goi_tu_kiem` chỉ thành viên trường sau công bố, người ngoài nhận cùng lỗi không tìm thấy.
Fixture W2 + W3. Mỗi lần thử nằm trong BEGIN ... ROLLBACK. Dữ liệu MÔ PHỎNG.
"""
import hashlib
import json

import pytest

from test_c1_phan_bo import _dong, _lan, _rows  # noqa: F401
from test_w2_rls import U, _as, pg  # noqa: F401
from test_w3_rls import G, du_lieu_w3  # noqa: F401

MO_TP = "update public.term set phase = 'OPEN' where id = '%s';" % G["TP"]
LOT = "select seed || ' ' || coalesce(muoi, '-') || ' ' || coalesce(cam_ket, '-') || ' ' || (cam_ket_luc is not null) " \
      "from public.term_lottery where term_id = '%s';"


def _chu(pg, sql):  # noqa: F811
    rc, out, err = pg.psql("begin; %s rollback;" % sql)
    assert rc == 0, err
    return out.splitlines()


def test_K1_mo_cong_thi_cam_ket(pg):  # noqa: F811
    out = _chu(pg, MO_TP + LOT % G["TP"] + "select count(*) || ' ' || max(after ->> 'cam_ket') from public.audit_log "
               "where action = 'cam_ket_hat_giong' and entity_id = '%s';" % G["TP"])
    seed, muoi, cam_ket, co_luc = out[0].split()
    assert 0 <= int(seed) < 2 ** 31 and len(muoi) == 64 and co_luc == "true"
    assert cam_ket == hashlib.sha256((seed + G["TP"] + muoi).encode("utf-8")).hexdigest()
    assert out[1] == "1 " + cam_ket


def test_K2_lay_hat_giong_dung_hat_giong_da_cam_ket(pg):  # noqa: F811
    out = _chu(pg, MO_TP + LOT % G["TP"]
               + "update public.term set phase = 'CLOSED' where id = '%s'; update public.term set phase = 'OPEN' where id = '%s';"
               % (G["TP"], G["TP"]) + LOT % G["TP"]
               + "update public.term set phase = 'DEMAND_REVIEW' where id = '%s';" % G["TP"]
               + "set local role service_role; select (public.lay_hat_giong('%s', '%s') -> 'data' ->> 'seed'); reset role;"
               % (G["TP"], U["a1"]) + "select count(*) from public.term_lottery where term_id = '%s';" % G["TP"])
    assert out[0] == out[1], "mở lại cổng không được đổi hạt giống hay cam kết"
    assert out[2] == out[0].split()[0] and out[3] == "1"


def test_K3_khong_cam_ket_muon(pg):  # noqa: F811
    # TD đã qua OPEN trước khi có BM4: lay_hat_giong sinh hạt giống như cũ, không có cam kết.
    out = _chu(pg, "set local role service_role; select public.lay_hat_giong('%s', '%s')::text; reset role;"
               % (G["TD"], U["a1"]) + LOT % G["TD"])
    assert json.loads(out[0])["ok"]
    assert out[1].split()[1:] == ["-", "-", "false"]


def test_K4_cach_sinh_hat_giong_khong_doi(pg):  # noqa: F811
    bt = "(('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint & 2147483647)::integer"
    out = _chu(pg, "select pg_get_functiondef('public.lay_hat_giong(uuid, uuid)'::regprocedure);"
               "select pg_get_functiondef('app.cam_ket_hat_giong()'::regprocedure);")
    nguon = "\n".join(out)
    assert nguon.count(bt) == 2, "trigger cam kết phải sinh hạt giống bằng đúng biểu thức của lay_hat_giong"
    assert "md5(" not in nguon


def _tu_kiem(pg, vai, pre=""):  # noqa: F811
    if vai == "anon":
        out = _chu(pg, pre + "set local role anonymous; select public.tu_kiem_ket_qua('%s')::text;" % G["TP"])
    else:
        rc, o, err = _as(pg, vai, pre, "select public.tu_kiem_ket_qua('%s')::text;" % G["TP"])
        assert rc == 0, err
        out = o.splitlines()
    return json.loads(out[-1])


CONG_BO_TP = (MO_TP + "update public.term set phase = 'DEMAND_REVIEW' where id = '%s';" % G["TP"])


def _xep_tp(chon=True):
    """Ghi một lần xếp cho TP bằng vai service_role (kèm gói tự kiểm), chọn và công bố."""
    goi = json.dumps({"du_lieu": {"dinhDang": 1, "hocSinh": []}, "ket_qua": [["HS00001", "T2", "CLB1", "regular", 1, 1]],
                      "bam_ket_qua": "b" * 64})
    sql = (CONG_BO_TP + "set local role service_role; do $x$ declare r jsonb; begin "
           "perform public.lay_hat_giong('%(t)s', '%(a)s'); "
           "r := public.ghi_lan_xep('%(t)s', '%(a)s', (select seed from public.term_lottery where term_id = '%(t)s'), "
           "'%(h)s', '%(h)s', %(rows)s); "
           "perform public.ghi_goi_tu_kiem((r -> 'data' ->> 'run_id')::uuid, '%(goi)s'::jsonb); end $x$; reset role; "
           % {"t": G["TP"], "a": U["a1"], "h": "c" * 64, "goi": goi,
              "rows": _rows(_dong("s1", day="dP", club=None, rank=None))})
    if chon:
        sql += ("update public.allocation_run set chosen_at = now() where term_id = '%s'; "
                "update public.term set phase = 'PUBLISHED' where id = '%s';" % (G["TP"], G["TP"]))
    return sql


@pytest.mark.parametrize("vai", ["anon", "s3", "a1"])
def test_K5_truoc_cong_bo_chi_co_cam_ket(pg, vai):  # noqa: F811
    d = _tu_kiem(pg, vai, CONG_BO_TP)["data"]
    assert d["cam_ket"] and d["cam_ket_luc"] and d["hoc_ky"] == "Precheck"
    assert d["hat_giong"] is None and d["muoi"] is None and d["da_cong_bo"] is False and d["co_goi"] is False


def test_K5_sau_cong_bo_lo_hat_giong_khop_cam_ket(pg):  # noqa: F811
    d = _tu_kiem(pg, "anon", _xep_tp())["data"]
    assert d["da_cong_bo"] is True and d["co_goi"] is True and d["bam_ket_qua"] == "b" * 64
    assert d["cam_ket"] == hashlib.sha256(("%d%s%s" % (d["hat_giong"], G["TP"], d["muoi"])).encode()).hexdigest()


def test_K5_hoc_ky_khong_ton_tai(pg):  # noqa: F811
    out = _chu(pg, "set local role anonymous; select public.tu_kiem_ket_qua('%s')::text;"
               % "00000000-0000-4000-8000-000000000999")
    assert json.loads(out[0])["errors"][0]["code"] == "khong_tim_thay"


@pytest.mark.parametrize("vai", ["a1", "s1", "z1"])
def test_K6_ghi_goi_chi_service_role(pg, vai):  # noqa: F811
    rc, _, err = _as(pg, vai, "", "select public.ghi_goi_tu_kiem(null, '{}'::jsonb);")
    assert rc != 0 and "permission denied" in err


def test_K6_goi_sai_dang_huy_ca_lan_xep(pg):  # noqa: F811
    # Cùng một câu lệnh như route web: gói sai dạng làm hỏng cả câu, lần xếp không được lưu.
    rc, _, err = pg.psql("begin; %s set local role service_role; with k as (select public.ghi_lan_xep('%s', '%s', "
                         "(select seed from public.term_lottery where term_id = '%s'), '%s', '%s', %s) as kq) "
                         "select k.kq, public.ghi_goi_tu_kiem((k.kq -> 'data' ->> 'run_id')::uuid, "
                         "'{\"du_lieu\": [], \"ket_qua\": [], \"bam_ket_qua\": \"x\"}'::jsonb) from k; rollback;"
                         % (CONG_BO_TP + "set local role service_role; select public.lay_hat_giong('%s', '%s'); reset role;"
                            % (G["TP"], U["a1"]), G["TP"], U["a1"], G["TP"], "c" * 64, "c" * 64,
                            _rows(_dong("s1", day="dP", club=None, rank=None))))
    assert rc != 0 and "goi_tu_kiem_sai" in err


def test_K6_khong_co_goi_thi_bo_qua(pg):  # noqa: F811
    out = _chu(pg, "set local role service_role; select public.ghi_goi_tu_kiem(null, null)::text, "
               "public.ghi_goi_tu_kiem(gen_random_uuid(), 'null'::jsonb)::text;")
    assert out[0].count('"ok": true') == 2


@pytest.mark.parametrize("vai,ma", [("s1", None), ("a1", None), ("c1", None), ("p1", None), ("s2", None),
                                    ("s3", "khong_tim_thay"), ("a2", "khong_tim_thay"), ("p2", "khong_tim_thay"),
                                    ("x1", "khong_tim_thay"), ("n1", "khong_tim_thay")])
def test_K6_tai_goi_chi_thanh_vien_truong(pg, vai, ma):  # noqa: F811
    rc, out, err = _as(pg, vai, _xep_tp(), "select public.tai_goi_tu_kiem('%s')::text;" % G["TP"])
    assert rc == 0, err
    kq = json.loads(out.splitlines()[-1])
    if ma is None:
        d = kq["data"]
        assert kq["ok"] and d["ket_qua"] == [["HS00001", "T2", "CLB1", "regular", 1, 1]] and d["term_id"] == G["TP"]
        assert d["cam_ket"] == hashlib.sha256(("%d%s%s" % (d["hat_giong"], G["TP"], d["muoi"])).encode()).hexdigest()
    else:
        assert kq["errors"][0]["code"] == ma and kq["data"] is None


def test_K6_tai_goi_truoc_cong_bo(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", _xep_tp(chon=False), "select public.tai_goi_tu_kiem('%s')::text;" % G["TP"])
    assert rc == 0, err
    assert json.loads(out.splitlines()[-1])["errors"][0]["code"] == "chua_cong_bo"


def test_K6_an_danh_khong_tai_duoc_goi(pg):  # noqa: F811
    rc, _, err = pg.psql("begin; set local role anonymous; select public.tai_goi_tu_kiem('%s'); rollback;" % G["TP"])
    assert rc != 0 and "permission denied" in err


def test_K6_bang_goi_khong_doc_truc_tiep(pg):  # noqa: F811
    rc, out, err = _as(pg, "a1", _xep_tp(), "select count(*) from public.goi_tu_kiem;")
    assert (rc == 0 and out.splitlines()[-1] == "0") or "permission denied" in err, (out, err)


# ------------------------------------------------------------------ sau kiểm tra độc lập (checker)
@pytest.mark.parametrize("pha,thay", [("OPEN", "0"), ("CLOSED", "1"), ("DEMAND_REVIEW", "1")])
def test_K7_khong_ai_doc_hat_giong_khi_cong_con_mo(pg, pha, thay):  # noqa: F811
    pre = MO_TP + ("update public.term set phase = '%s' where id = '%s';" % (pha, G["TP"]) if pha != "OPEN" else "")
    for vai in ("a1", "z1"):
        rc, out, err = _as(pg, vai, pre, "select count(*) from public.term_lottery where term_id = '%s';" % G["TP"])
        assert rc == 0, err
        assert out.splitlines()[-1] == thay, (vai, pha)


@pytest.mark.parametrize("vai", ["", "set local role service_role;"])
@pytest.mark.parametrize("cot", ["seed = seed + 1", "muoi = repeat('0', 64)", "cam_ket = repeat('0', 64)",
                                 "cam_ket_luc = now() + interval '1 day'"])
def test_K8_hat_giong_va_cam_ket_khong_sua_duoc(pg, vai, cot):  # noqa: F811
    rc, _, err = pg.psql("begin; %s %s update public.term_lottery set %s where term_id = '%s'; rollback;"
                         % (MO_TP, vai, cot, G["TP"]))
    assert rc != 0 and "hat_giong_da_khoa" in err


def test_K9_chi_giu_goi_cua_5_lan_xep_moi_nhat(pg):  # noqa: F811
    goi = json.dumps({"du_lieu": {}, "ket_qua": [], "bam_ket_qua": "b" * 64})

    def lan(n, dau):
        body = ""
        for i in range(n):
            body += ("r := public.ghi_lan_xep('%(t)s', '%(a)s', (select seed from public.term_lottery where term_id = '%(t)s'), "
                     "'%(h)s', '%(h)s', %(rows)s); perform public.ghi_goi_tu_kiem((r -> 'data' ->> 'run_id')::uuid, '%(g)s'::jsonb);"
                     % {"t": G["TP"], "a": U["a1"], "h": ("%x" % (dau + i)) * 64, "g": goi,
                        "rows": _rows(_dong("s1", day="dP", club=None, rank=None))})
        return "set local role service_role; do $x$ declare r jsonb; begin " + body + " end $x$; reset role; "

    out = _chu(pg, CONG_BO_TP + "set local role service_role; select public.lay_hat_giong('%s', '%s'); reset role;"
               % (G["TP"], U["a1"]) + lan(1, 1)
               + lan(7, 2)
               + "select count(*), count(*) filter (where exists (select 1 from public.allocation_run x "
               "where x.id = run_id and x.chosen_at is not null)) from public.goi_tu_kiem;")
    # (lần xếp mới xoá lần đã chọn - SUA-F1 - nên lần đã chọn luôn là lần mới nhất và nằm trong 5 gói được giữ)
    assert out[-1] == "5|0"
