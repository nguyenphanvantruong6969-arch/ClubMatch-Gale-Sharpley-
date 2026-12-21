# -*- coding: utf-8 -*-
"""LT2 (web): migration 20261220140000_lt2_xoa_theo_yeu_cau.sql — xoá dữ liệu một học sinh theo yêu cầu.

X1  Ai được yêu cầu: admin trường, phụ huynh ĐÃ xác minh, PA; không phải học sinh, phụ huynh chưa xác minh, admin trường khác.
X2  Ẩn ngay: dòng thành viên không ai đọc được (trừ PA), tên / mã HS / lớp / dòng danh sách được cất đi, nhật ký không có mã HS.
X3  Không ai tự gỡ cờ ẩn qua API; cột sao_luu không đọc được qua API.
X4  Huỷ trong 30 ngày: khôi phục y như cũ; người lạ không huỷ được; quá hạn thì không huỷ được.
X5  Đến hạn: don_du_lieu_het_han(true) chỉ đếm; (false) xoá hẳn, kết quả xếp còn lại với định danh băm có muối,
    tệp Blob vào hàng đợi, hồ sơ bị xoá; chế độ chỉ đọc thì không xoá.
X6  Danh sách cho admin / phụ huynh; hàng đợi tệp chỉ máy chủ gọi được.
Fixture W2: a1 admin O1, a2 admin O2, s1 / s2 học sinh O1, p1 phụ huynh ĐÃ xác minh của s1, p2 CHƯA xác minh của s2,
z1 platform admin. Dữ liệu MÔ PHỎNG. Mọi lần thử nằm trong BEGIN ... ROLLBACK.
"""
import json
import re

from test_w2_rls import ORG1, U, _as, pg  # noqa: F401

MS_S1 = "(select id from public.membership where org_id = '%s' and user_id = '%s')" % (ORG1, U["s1"])
MS_S2 = "(select id from public.membership where org_id = '%s' and user_id = '%s')" % (ORG1, U["s2"])
TERM = "00000000-0000-0000-0000-0000000e1001"
DAY = "00000000-0000-0000-0000-0000000e1002"
CLUB = "00000000-0000-0000-0000-0000000e1003"
RUN = "00000000-0000-0000-0000-0000000e1004"
CH = "00000000-0000-0000-0000-0000000e1005"
ATT = "00000000-0000-0000-0000-0000000e1006"

# Học kỳ đã xếp, có kết quả, bài làm MEDIA, danh sách, mã phụ huynh cho s1 (bỏ qua trigger kiểm khi gieo).
GIEO = """
set local session_replication_role = replica;
update public.membership set class_name = '10A1' where id = {ms};
update public.profile set full_name = 'Nguyen Van S1' where user_id = '{s1}';
insert into public.roster_entry (org_id, email, full_name, class_name, student_code, claimed_by, claimed_at)
  values ('{O1}', 's1@t.test', 'Nguyen Van S1', '10A1', 'S001', '{s1}', now());
insert into public.term (id, org_id, name, phase) values ('{term}', '{O1}', 'HK', 'PUBLISHED');
insert into public.session_day (id, term_id, label, weekday) values ('{day}', '{term}', 'T2', 1);
insert into public.club (id, term_id, day_id, name, type, capacity) values ('{club}', '{term}', '{day}', 'Robot', 'LIMITED', 10);
insert into public.allocation_run (id, org_id, term_id, seed, input_hash, result_hash, chosen_at)
  values ('{run}', '{O1}', '{term}', 7, repeat('a', 64), repeat('b', 64), now());
insert into public.allocation_result (run_id, term_id, membership_id, day_id, club_id, rank, tier, round_num, lottery_no, reason, lines)
  values ('{run}', '{term}', {ms}, '{day}', '{club}', 1, 'T1', 1, 42, '', '[]');
insert into public.challenge (id, club_id, kind, title, duration_sec, opens_at, closes_at)
  values ('{ch}', '{club}', 'MEDIA', 'Video', 600, now() - interval '9 days', now() + interval '1 day');
insert into public.attempt (id, challenge_id, membership_id, deadline_at) values ('{att}', '{ch}', {ms}, now());
insert into public.media_object (path, attempt_id, size_bytes, mime)
  values ('{att}/00000000-0000-0000-0000-000000000099/bai.mp4', '{att}', 10, 'video/mp4');
insert into public.parent_link_code (org_id, student_user_id, ma, het_han) values ('{O1}', '{s1}', 'ABCDEFGH', now() + interval '1 day');
insert into public.notification (user_id, org_id, kind) values ('{s1}', '{O1}', 'lt2');
set local session_replication_role = origin;
""".format(ms=MS_S1, s1=U["s1"], O1=ORG1, term=TERM, day=DAY, club=CLUB, run=RUN, ch=CH, att=ATT)


def _yc_boi(ai):
    """SQL (chạy trước, với quyền chủ) để `ai` gửi yêu cầu xoá cho s1."""
    return ("set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); "
            "select public.yeu_cau_xoa_hoc_sinh(%s); reset role;" % (U[ai], MS_S1))


def _rpc(pg, actor, call, truoc="", sau=""):  # noqa: F811
    rc, out, err = _as(pg, actor, GIEO + truoc, "select 'KQ:' || (%s)::text;" % call + sau)
    assert rc == 0, err
    dong = out.strip().splitlines()
    i = next(k for k, x in enumerate(dong) if x.startswith("KQ:"))
    return json.loads(dong[i][3:]), dong[i + 1:]


def _yc(actor, ms=MS_S1):
    return "public.yeu_cau_xoa_hoc_sinh(%s, 'Gia dinh chuyen truong')" % ms


def _ma_loi(kq):
    return kq["errors"][0]["code"] if not kq["ok"] else None


# ------------------------------------------------------------------ X1
def test_X1_ai_duoc_yeu_cau(pg):  # noqa: F811
    # Id thành viên lấy với quyền chủ (người không được phép có khi còn không đọc được dòng đó).
    for ai, ms, duoc in (("a1", MS_S1, True), ("p1", MS_S1, True), ("z1", MS_S1, True),
                         ("s1", MS_S1, False), ("p2", MS_S2, False), ("a2", MS_S1, False), ("c1", MS_S1, False)):
        kq, _ = _rpc(pg, ai, "public.yeu_cau_xoa_hoc_sinh(current_setting('lt2.ms')::uuid)",
                     truoc="select set_config('lt2.ms', %s::text, true);" % ms)
        assert (_ma_loi(kq) is None) == duoc, (ai, kq)
        if not duoc:
            assert _ma_loi(kq) == "khong_du_quyen", (ai, kq)
    # Thành viên không phải học sinh (admin a1) thì không có gì để xoá theo luồng này.
    kq, _ = _rpc(pg, "z1", "public.yeu_cau_xoa_hoc_sinh((select id from public.membership where user_id = '%s'))" % U["a1"])
    assert _ma_loi(kq) == "khong_tim_thay"


def test_X1_khong_yeu_cau_hai_lan_va_ly_do_qua_dai(pg):  # noqa: F811
    kq, _ = _rpc(pg, "z1", "public.yeu_cau_xoa_hoc_sinh(current_setting('lt2.ms')::uuid)",
                 truoc="select set_config('lt2.ms', %s::text, true);" % MS_S1 + _yc_boi("a1"))
    assert _ma_loi(kq) == "da_co_yeu_cau"
    kq, _ = _rpc(pg, "a1", "public.yeu_cau_xoa_hoc_sinh(%s, '%s')" % (MS_S1, "x" * 301))
    assert _ma_loi(kq) == "du_lieu_sai"


# ------------------------------------------------------------------ X2 + X3
def test_X2_an_ngay_khoi_moi_trang(pg):  # noqa: F811
    sau = """
      select count(*) from public.membership where user_id = '{s1}';
      reset role;
      select coalesce(nullif(full_name, ''), '<rong>') from public.profile where user_id = '{s1}';
      select count(*) from public.roster_entry where claimed_by = '{s1}';
      select coalesce(student_code, '-') || '/' || coalesce(class_name, '-') || '/' || (an_luc is not null)::text || '/' || status
        from public.membership where user_id = '{s1}' and org_id = '{O1}';
      select count(*) from public.audit_log where (coalesce(before::text, '') || coalesce(after::text, '')) like '%S001%'
        and action <> 'insert' and at > now() - interval '1 minute';
    """.format(s1=U["s1"], O1=ORG1)
    kq, d = _rpc(pg, "a1", _yc("a1"), sau=sau)
    assert kq["ok"], kq
    assert d == ["0", "<rong>", "0", "-/-/true/left", "0"]
    # Các vai khác cũng không thấy dòng thành viên đã ẩn; PA vẫn thấy.
    for ai, mong in (("s1", "0"), ("p1", "0"), ("z1", "1")):
        rc, out, err = _as(pg, ai, GIEO + _yc_boi("a1"),
                           "select count(*) from public.membership where user_id = '%s';" % U["s1"])
        assert rc == 0, err
        assert out.strip().splitlines()[-1] == mong, ai


def test_X3_khong_tu_go_co_an_khong_doc_sao_luu(pg):  # noqa: F811
    truoc = GIEO + _yc_boi("a1")
    rc, _, err = _as(pg, "z1", truoc, "update public.membership set an_luc = null where user_id = '%s';" % U["s1"])
    assert rc != 0 and "an_luc" in err
    rc, _, err = _as(pg, "a1", truoc, "select sao_luu from public.yeu_cau_xoa;")
    assert rc != 0 and "permission denied" in err
    rc, out, err = _as(pg, "a1", truoc, "select count(*) from public.yeu_cau_xoa;")
    assert rc == 0 and out.strip().splitlines()[-1] == "1", err
    rc, out, err = _as(pg, "a2", truoc, "select count(*) from public.yeu_cau_xoa;")
    assert rc == 0 and out.strip().splitlines()[-1] == "0", err


# ------------------------------------------------------------------ X4
def _id_yc():
    return "(select id from public.yeu_cau_xoa order by tao_luc desc limit 1)"


def test_X4_huy_khoi_phuc_nhu_cu(pg):  # noqa: F811
    truoc = "set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); " \
            "select public.yeu_cau_xoa_hoc_sinh(%s); reset role;" % (U["p1"], MS_S1)
    sau = """
      reset role;
      select student_code || '/' || class_name || '/' || (an_luc is null)::text || '/' || status from public.membership where user_id = '{s1}' and org_id = '{O1}';
      select full_name from public.profile where user_id = '{s1}';
      select count(*) from public.roster_entry where claimed_by = '{s1}' and email = 's1@t.test';
      select trang_thai || '/' || (sao_luu is null)::text from public.yeu_cau_xoa;
    """.format(s1=U["s1"], O1=ORG1)
    kq, d = _rpc(pg, "a1", "public.huy_yeu_cau_xoa(%s)" % _id_yc(), truoc=truoc, sau=sau)
    assert kq["ok"] and kq["data"]["ma_hs_da_dung"] is False, kq
    assert d == ["S001/10A1/true/active", "Nguyen Van S1", "1", "da_huy/true"]


def test_X4_nguoi_la_va_qua_han_khong_huy_duoc(pg):  # noqa: F811
    truoc = "set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); " \
            "select public.yeu_cau_xoa_hoc_sinh(%s); reset role;" % (U["a1"], MS_S1)
    for ai in ("s2", "p2", "a2", "c1"):
        kq, _ = _rpc(pg, ai, "public.huy_yeu_cau_xoa(%s)" % _id_yc(), truoc=truoc)
        assert _ma_loi(kq) in ("khong_du_quyen", "khong_tim_thay"), (ai, kq)
    qua_han = truoc + "update public.yeu_cau_xoa set xoa_luc = now() - interval '1 second';"
    kq, _ = _rpc(pg, "a1", "public.huy_yeu_cau_xoa(%s)" % _id_yc(), truoc=qua_han)
    assert _ma_loi(kq) == "khong_huy_duoc"


# ------------------------------------------------------------------ X5
DEN_HAN = ("set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); "
           "select public.yeu_cau_xoa_hoc_sinh(%s); reset role; "
           "update public.yeu_cau_xoa set xoa_luc = now() - interval '1 minute';" % (U["a1"], MS_S1))

KIEM_XOA = """
reset role;
select json_build_object(
  'ms', (select count(*) from public.membership where user_id = '{s1}'),
  'kq', (select count(*) from public.allocation_result where run_id = '{run}'),
  'an_danh', (select string_agg(dinh_danh, ',') from public.ket_qua_an_danh where run_id = '{run}' and lottery_no = 42),
  'tep', (select string_agg(path, ',') from public.tep_cho_xoa),
  'ho_so', (select count(*) from public.profile where user_id = '{s1}'),
  'ph', (select count(*) from public.guardian_link where student_user_id = '{s1}'),
  'ma_ph', (select count(*) from public.parent_link_code where student_user_id = '{s1}'),
  'tb', (select count(*) from public.notification where user_id = '{s1}' and kind = 'lt2'),
  'bai', (select count(*) from public.attempt where id = '{att}'),
  'yc', (select trang_thai || '/' || (sao_luu is null)::text
              || case when trang_thai = 'da_xoa' then '/' || (membership_id is null and student_user_id is null and ly_do is null)::text else '' end
         from public.yeu_cau_xoa),
  'nhat_ky', (select count(*) from public.audit_log where action = 'xoa_du_lieu_hoc_sinh'))::text;
""".format(s1=U["s1"], run=RUN, att=ATT)


def _don(pg, chi_dem, truoc=""):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s %s set local role service_role; select public.don_du_lieu_het_han(%s)::text; %s rollback;"
                           % (GIEO, DEN_HAN, truoc, "true" if chi_dem else "false", KIEM_XOA))
    assert rc == 0, err
    d = out.strip().splitlines()
    return json.loads(d[-2]), json.loads(d[-1])


def test_X5_chi_dem_khong_xoa(pg):  # noqa: F811
    kq, con = _don(pg, chi_dem=True)
    assert kq["ok"] and kq["data"]["so_dong"]["yeu_cau_xoa"] == 1
    assert con["ms"] == 1 and con["kq"] == 1 and con["yc"] == "cho/false" and con["tep"] is None


def test_X5_xoa_han_giu_ket_qua_an_danh(pg):  # noqa: F811
    kq, con = _don(pg, chi_dem=False)
    assert kq["ok"] and kq["data"]["so_dong"]["yeu_cau_xoa"] == 1
    assert con["ms"] == 0 and con["kq"] == 0 and con["bai"] == 0
    assert con["ho_so"] == 0 and con["ph"] == 0 and con["ma_ph"] == 0 and con["tb"] == 0
    assert con["yc"] == "da_xoa/true/true" and con["nhat_ky"] == 1
    assert con["tep"] == "%s/" % ATT   # cả thư mục lượt làm, kể cả tệp chưa xác nhận
    dd = con["an_danh"]
    assert dd and re.fullmatch(r"[0-9a-f]{64}", dd)
    # Băm có muối: không trùng sha256 trần của id thành viên, và muối riêng mỗi trường không ra API.
    rc, out, err = pg.psql("select encode(sha256(convert_to(id::text, 'UTF8')), 'hex') from public.membership "
                           "where user_id = '%s' and org_id = '%s';" % (U["s1"], ORG1))
    assert rc == 0 and out.strip() != dd, err


def test_X5_chi_doc_thi_khong_xoa(pg):  # noqa: F811
    bat = "update public.app_setting set read_only = true, read_only_reason = 'bao tri', read_only_since = now();"
    kq, con = _don(pg, chi_dem=False, truoc=bat)
    assert not kq["ok"] and kq["errors"][0]["code"] == "chi_doc_dang_bat"
    assert con["ms"] == 1 and con["yc"] == "cho/false"


# ------------------------------------------------------------------ X6
def test_X6_danh_sach_admin_va_phu_huynh(pg):  # noqa: F811
    truoc = "set local role authenticated; select set_config('request.jwt.claim.sub', '%s', true); " \
            "select public.yeu_cau_xoa_hoc_sinh(%s); reset role;" % (U["p1"], MS_S1)
    kq, _ = _rpc(pg, "a1", "public.ds_yeu_cau_xoa('%s')" % ORG1, truoc=truoc)
    assert kq["ok"] and len(kq["data"]) == 1
    assert kq["data"][0]["ten"] == "Nguyen Van S1" and kq["data"][0]["ma_hs"] == "S001" and kq["data"][0]["vai"] == "parent"
    kq, _ = _rpc(pg, "a2", "public.ds_yeu_cau_xoa('%s')" % ORG1, truoc=truoc)
    assert _ma_loi(kq) == "khong_du_quyen"
    kq, _ = _rpc(pg, "p1", "public.con_co_the_xoa()", truoc=truoc)
    assert kq["ok"] and len(kq["data"]) == 1 and kq["data"][0]["yeu_cau"] is not None
    kq, _ = _rpc(pg, "p2", "public.con_co_the_xoa()")
    assert kq["ok"] and kq["data"] == []


def test_X6_hang_doi_tep_chi_may_chu(pg):  # noqa: F811
    for call in ("public.lay_tep_cho_xoa(10)", "public.da_xoa_tep(array['x'])", "app.xoa_hoc_sinh_den_han(false)"):
        rc, _, err = _as(pg, "z1", "", "select %s;" % call)
        assert rc != 0 and "permission denied" in err, call
    rc, out, err = pg.psql("begin; insert into public.tep_cho_xoa (path, org_id) values ('a/b', '%s'); "
                           "set local role service_role; select public.lay_tep_cho_xoa(10)::text; "
                           "select public.da_xoa_tep(array['a/b']); select count(*) from public.tep_cho_xoa; rollback;" % ORG1)
    assert rc == 0, err
    assert out.strip().splitlines()[-3:] == ['["a/b"]', "1", "0"]


def test_X2_em_bi_an_mat_quyen_o_truong(pg):  # noqa: F811
    """Ẩn = không còn là thành viên đang hoạt động: mọi hàm kiểm quyền (has_role, is_member) trả false."""
    rc, out, err = _as(pg, "s1", GIEO + _yc_boi("a1"),
                       "select public.has_role('%s', array['student'])::text || '/' || public.is_member('%s')::text;" % (ORG1, ORG1))
    assert rc == 0, err
    assert out.strip().splitlines()[-1] == "false/false"


def test_X4_phu_huynh_bi_go_lien_ket_khong_huy_duoc(pg):  # noqa: F811
    truoc = _yc_boi("p1") + "delete from public.guardian_link where parent_user_id = '%s';" % U["p1"]
    kq, _ = _rpc(pg, "p1", "public.huy_yeu_cau_xoa(%s)" % _id_yc(), truoc=truoc)
    assert _ma_loi(kq) in ("khong_du_quyen", "khong_tim_thay"), kq
