# -*- coding: utf-8 -*-
"""NF3: thông báo đẩy (Web Push). Fixture W2: s1, s2 học sinh O1; a1 admin O1. Mỗi lần thử nằm trong BEGIN ... ROLLBACK.

Dữ liệu MÔ PHỎNG (endpoint giả, khoá giả đúng dạng base64url).
"""
import json

from test_c1_phan_bo import BAT_CHI_DOC, _ma  # noqa: F401
from test_w2_rls import ORG1, U, _as, pg  # noqa: F401

EP = "https://fcm.googleapis.com/fcm/send/%s"
K = "B" + "a" * 86
A = "c" * 22


def _luu(ep=EP % "may1", k=K, a=A):
    return "select public.luu_push('%s', '%s', '%s')::text; " % (ep, k, a)


def _chay(pg, actor, pre, body):  # noqa: F811
    rc, out, err = _as(pg, actor, pre, body)
    assert rc == 0, err
    return out.splitlines()


def _j(s):
    return json.loads(s)


def _sr(pg, pre, body):  # noqa: F811
    rc, out, err = pg.psql("begin; %s set local role service_role; %s rollback;" % (pre, body))
    assert rc == 0, err
    return out.splitlines()


def _ngam(actor, *bt):
    return ("do $n$ begin perform set_config('request.jwt.claim.sub', '%s', true); %s end $n$; "
            % (U[actor], " ".join("perform %s;" % b for b in bt)))


TB = ("insert into public.notification (user_id, org_id, kind, payload, created_at) values "
      "('%s', '%s', 'moi_vao_clb', '{\"term_name\": \"HK1\"}', %s); ")


def test_bat_va_tat_tren_may_cua_minh(pg):  # noqa: F811
    out = _chay(pg, "s1", "", _luu() + _luu() + "select count(*) from public.push_subscription; " +
                "select public.xoa_push('%s')::text; " % (EP % "may1") + "select count(*) from public.push_subscription; ")
    assert _j(out[0])["data"]["so_may"] == 1 and _j(out[1])["data"]["so_may"] == 1
    assert out[2] == "1" and _j(out[3])["data"]["da_xoa"] == 1 and out[4] == "0"


def test_du_lieu_sai_va_chua_dang_nhap_va_chi_doc(pg):  # noqa: F811
    for body in (_luu(ep="http://fcm.googleapis.com/fcm/send/xxxxxxxx"), _luu(ep="https://dich-vu-la.example.test/xxxxxxxx"),
                 _luu(ep="https://fcm.googleapis.com.evil.test/xxxxxxxx"), _luu(k="khong hop le!" * 3), _luu(a="ngan")):
        assert _ma(_j(_chay(pg, "s1", "", body)[0])) == "du_lieu_sai"
    assert _ma(_j(_chay(pg, "s1", BAT_CHI_DOC, _luu())[0])) == "che_do_chi_doc"
    rc, out, _ = pg.as_actor("anon", _luu())
    assert rc != 0 or "khong_dang_nhap" in out


def test_may_chuyen_nguoi_va_khong_thay_may_nguoi_khac(pg):  # noqa: F811
    pre = _ngam("s1", "public.luu_push('%s', '%s', '%s')" % (EP % "chung", K, A))
    out = _chay(pg, "s2", pre, "select count(*) from public.push_subscription; " +
                "select public.xoa_push('%s')::text; " % (EP % "chung") + _luu(ep=EP % "chung") +
                "reset role; select user_id from public.push_subscription; ")
    assert out[0] == "0" and _j(out[1])["data"]["da_xoa"] == 0
    assert out[-1] == U["s2"]


def test_biet_endpoint_khong_chiem_duoc_may_nguoi_khac(pg):  # noqa: F811
    pre = _ngam("s1", "public.luu_push('%s', '%s', '%s')" % (EP % "cua-s1", K, A))
    out = _chay(pg, "s2", pre, _luu(ep=EP % "cua-s1", k="B" + "z" * 86) + "reset role; select user_id || ':' || p256dh from public.push_subscription; ")
    assert _ma(_j(out[0])) == "du_lieu_sai" and out[-1] == U["s1"] + ":" + K


def test_toi_da_10_may_moi_nguoi(pg):  # noqa: F811
    body = "".join(_luu(ep=EP % ("m%02d" % i)) for i in range(12)) + "select count(*) from public.push_subscription; "
    out = _chay(pg, "s1", "", body)
    assert out[-1] == "10"


def test_lay_push_chi_service_role_va_danh_dau(pg):  # noqa: F811
    pre = (_ngam("s1", "public.luu_push('%s', '%s', '%s')" % (EP % "a", K, A), "public.luu_push('%s', '%s', '%s')" % (EP % "b", K, A))
           + (TB % (U["s1"], ORG1, "now()")) + (TB % (U["s2"], ORG1, "now()"))
           + (TB % (U["s1"], ORG1, "now() - interval '2 days'")))
    rc, out, _ = _as(pg, "s1", pre, "select public.lay_push_can_gui(10)::text; ")
    assert rc != 0
    out = _sr(pg, pre, "select public.lay_push_can_gui(10)::text; select public.lay_push_can_gui(10)::text; "
              "select count(*) from public.notification where pushed_at is not null and (user_id = '%s' "
              "or created_at < now() - interval '1 day'); " % U["s2"])
    ds = [x for x in _j(out[0]) if x["kind"] == "moi_vao_clb"]
    assert sorted(x["endpoint"] for x in ds) == [EP % "a", EP % "b"]
    assert all(x["kind"] == "moi_vao_clb" and x["term_name"] == "HK1" and x["p256dh"] == K and x["lan"] is None for x in ds)
    assert _j(out[1]) == [] and out[2] == "0"   # s2 chưa bật máy, thông báo cũ quá 24 giờ: không đánh dấu


def test_xoa_may_hong(pg):  # noqa: F811
    pre = _ngam("s1", "public.luu_push('%s', '%s', '%s')" % (EP % "a", K, A))
    out = _sr(pg, pre, "select public.xoa_push_hong(array['%s', 'https://fcm.googleapis.com/fcm/send/khac']); "
              "select count(*) from public.push_subscription; " % (EP % "a"))
    assert out == ["1", "0"]


def test_bang_khong_ghi_thang(pg):  # noqa: F811
    rc, _, _ = _as(pg, "s1", "", "insert into public.push_subscription (user_id, endpoint, p256dh, auth) "
                   "values ('%s', '%s', '%s', '%s');" % (U["s1"], EP % "x", K, A))
    assert rc != 0
