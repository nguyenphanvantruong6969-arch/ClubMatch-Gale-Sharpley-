# -*- coding: utf-8 -*-
"""A6: che do chi doc. Chi platform_admin bat/tat (dat_che_do_chi_doc); khi bat, moi ghi tu nguoi dung (co JWT) bi chan
voi loi 25006, ke ca qua ham SECURITY DEFINER; viec cua may chu (khong JWT) van chay. Moi bang public deu co trigger.

Fixture W2: a1 admin O1, s1 hoc sinh O1, z1 PA. Moi lan thu nam trong BEGIN ... ROLLBACK.
"""
import json

from test_w2_rls import ORG1, U, _as, pg  # noqa: F401

BAT = "update public.app_setting set read_only = true, read_only_reason = 'bao tri' where id;"


def _rpc(pg, actor, call, pre_su="", sau=""):  # noqa: F811
    rc, out, err = _as(pg, actor, pre_su, "select %s::text;" % call + sau)
    assert rc == 0, err
    lines = out.splitlines()
    return json.loads(lines[0]), lines[1:]


def test_nguoi_dang_nhap_doc_duoc_an_danh_thi_khong(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", "", "select read_only::text from public.app_setting;")
    assert rc == 0, err
    assert out.strip() == "false"
    rc, _, err = pg.psql("begin; set local role anonymous; select read_only from public.app_setting; rollback;")
    assert rc != 0 and "permission denied" in err


def test_chi_pa_bat_duoc(pg):  # noqa: F811
    for ai in ("a1", "s1"):
        kq, _ = _rpc(pg, ai, "public.dat_che_do_chi_doc(true, 'x')")
        assert not kq["ok"] and kq["errors"][0]["code"] == "khong_du_quyen"
    kq, du = _rpc(pg, "z1", "public.dat_che_do_chi_doc(true, '  Sao luu cuoi tuan  ')",
                  sau="reset role; select read_only::text || ':' || read_only_reason from public.app_setting;"
                      "select count(*) from public.audit_log where action = 'dat_che_do_chi_doc';")
    assert kq["ok"] and kq["data"] == {"read_only": True, "reason": "Sao luu cuoi tuan"}
    assert du == ["true:Sao luu cuoi tuan", "1"]


def test_khong_ai_ghi_thang_bang_cai_dat(pg):  # noqa: F811
    for ai in ("a1", "z1"):
        rc, _, err = _as(pg, ai, "", "update public.app_setting set read_only = true;")
        assert rc != 0 and "permission denied" in err


def test_ly_do_qua_dai_bi_tu_choi(pg):  # noqa: F811
    kq, _ = _rpc(pg, "z1", "public.dat_che_do_chi_doc(true, '%s')" % ("x" * 301))
    assert not kq["ok"] and kq["errors"][0]["code"] == "du_lieu_sai"


def test_khi_bat_nguoi_dung_khong_ghi_duoc(pg):  # noqa: F811
    # ghi thang qua RLS
    rc, _, err = _as(pg, "s1", BAT, "update public.profile set full_name = 'Moi' where user_id = '%s';" % U["s1"])
    assert rc != 0 and "che_do_chi_doc" in err
    # ghi qua ham SECURITY DEFINER (A5)
    rc, _, err = _as(pg, "a1", BAT, "select public.ky_thoa_thuan_du_lieu('%s', 'v1', 'A', 'B');" % ORG1)
    assert rc != 0 and "che_do_chi_doc" in err


def test_khi_bat_van_doc_duoc(pg):  # noqa: F811
    rc, out, err = _as(pg, "s1", BAT, "select count(*) from public.profile where user_id = '%s';" % U["s1"])
    assert rc == 0, err
    assert out.strip() == "1"


def test_cau_update_khong_cham_dong_nao_khong_bi_chan(pg):  # noqa: F811
    rc, _, err = _as(pg, "s1", BAT, "update public.profile set full_name = 'x' where false;")
    assert rc == 0, err


def test_khi_bat_may_chu_van_ghi_duoc(pg):  # noqa: F811
    # pre_su chay voi vai chu so huu, chua co JWT: nhu viec may chu/migration.
    rc, out, err = _as(pg, "s1", BAT + "update public.profile set full_name = 'May chu' where user_id = '%s';" % U["s1"],
                       "select full_name from public.profile where user_id = '%s';" % U["s1"])
    assert rc == 0, err
    assert out.strip() == "May chu"


def test_khi_tat_lai_ghi_binh_thuong_va_co_nhat_ky(pg):  # noqa: F811
    kq, du = _rpc(pg, "z1", "public.dat_che_do_chi_doc(false)", pre_su=BAT,
                  sau="update public.profile set full_name = 'Sau bao tri' where user_id = '%s';"
                      "reset role; select read_only::text || ':' || coalesce(read_only_reason, '-') from public.app_setting;"
                      "select count(*) from public.audit_log where action = 'dat_che_do_chi_doc';" % U["z1"])
    assert kq["ok"] and kq["data"]["read_only"] is False
    assert du == ["false:-", "1"]


def test_pa_tat_duoc_khi_dang_bat(pg):  # noqa: F811
    # bat roi tat trong cung giao dich: hai dong nhat ky, ghi lai binh thuong
    kq, du = _rpc(pg, "z1", "public.dat_che_do_chi_doc(true, 'x')",
                  sau="select public.dat_che_do_chi_doc(false)::text;"
                      "reset role; select count(*) from public.audit_log where action = 'dat_che_do_chi_doc';")
    assert kq["ok"]
    assert json.loads(du[0])["ok"]
    assert du[1] == "2"


def test_moi_bang_public_deu_co_trigger_chi_doc(pg):  # noqa: F811
    rc, out, err = pg.psql("""
        select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname <> 'app_setting'
          and not exists (select 1 from pg_trigger t where t.tgrelid = c.oid and t.tgname = 'a0_chi_doc' and not t.tgisinternal)
        order by 1;""")
    assert rc == 0, err
    thieu = [x for x in out.split() if x]
    assert thieu == [], "Bang moi phai goi app.gan_chan_chi_doc: %s" % thieu


def test_nguoi_dung_khong_goi_duoc_ham_gan_trigger(pg):  # noqa: F811
    rc, _, err = _as(pg, "z1", "", "select app.gan_chan_chi_doc('public.profile');")
    assert rc != 0 and "permission denied" in err
