# -*- coding: utf-8 -*-
"""GL9 lô B: policy SELECT mới của registration / preference / medal cho ĐÚNG các dòng như policy cũ.

Trong cùng một giao dịch bị huỷ: đọc id dưới policy đang có (sau migration GL9), dựng lại policy cũ (chép nguyên từ
W3), đọc lại, so hai kết quả theo từng vai và từng tình huống. Dữ liệu MÔ PHỎNG (fixture W2 + W3).
Chỉ chạy được khi có Postgres (như ma trận RLS).
"""
import pytest

from test_w2_rls import ORG1, ORG2, U, pg  # noqa: F401
from test_w3_rls import S4, du_lieu_w3  # noqa: F401  (du_lieu_w3: autouse)

CU = """
drop policy registration_select on public.registration;
create policy registration_select on public.registration for select to authenticated
  using (public.my_student_membership(membership_id) or public.term_admin(term_id)
         or public.guardian_of_membership(membership_id));
drop policy preference_select on public.preference;
create policy preference_select on public.preference for select to authenticated
  using (public.owns_registration(registration_id) or public.term_admin(term_id) or public.reg_guardian(registration_id));
drop policy medal_select on public.medal;
create policy medal_select on public.medal for select to authenticated
  using (public.owns_registration(registration_id) or public.term_admin(term_id) or public.reg_guardian(registration_id));
"""

# s1..s3 học sinh, s4 học sinh khác, p1 phụ huynh đã xác minh, p2 chưa, c1 phụ trách CLB, a1 admin trường, a2 admin
# trường khác, x1 admin chờ duyệt, o1 ngoài trường, z1 quản trị nền tảng, n1 chưa có hồ sơ, anon.
ACTORS = ["s1", "s2", "s3", "s4", "p1", "p2", "c1", "a1", "a2", "x1", "o1", "z1", "n1", "anon"]

_S = "(select id from public.membership where user_id = '%s' and role = 'student')"
TINH_HUONG = {
    "goc": "",
    "pa_dong_khoa": "update public.mo_khoa_khan set dong_luc = now();",
    "pa_het_han": "update public.mo_khoa_khan set mo_luc = now() - interval '2 hour', het_luc = now() - interval '90 minute';",
    "pa_mot_truong": "update public.mo_khoa_khan set dong_luc = now() where org_id = '%s';" % ORG2,
    "hs_bi_ngung": "update public.membership set status = 'pending' where user_id = '%s';" % U["s1"],
    "xac_minh_p2": "update public.guardian_link set verified_at = now() where parent_user_id = '%s';" % U["p2"],
    "bo_xac_minh_p1": "update public.guardian_link set verified_at = null where parent_user_id = '%s';" % U["p1"],
    "phu_huynh_cung_la_admin": "insert into public.guardian_link (parent_user_id, student_user_id, org_id, verified_at) "
                               "values ('%s', '%s', '%s', now());" % (U["a2"], U["s1"], ORG1),
    "lien_ket_khac_truong": "insert into public.guardian_link (parent_user_id, student_user_id, org_id, verified_at) "
                            "values ('%s', '%s', '%s', now());" % (U["p1"], U["s3"], ORG1),
    "admin_la_hoc_sinh_truong_khac": "insert into public.membership (org_id, user_id, role, status, student_code) "
                                     "values ('%s', '%s', 'student', 'active', 'S099');" % (ORG2, U["a1"]),
}

DOC = """select coalesce(string_agg(k, ',' order by k), '') from (
  select 'registration:' || id::text as k from public.registration
  union all select 'preference:' || registration_id || ':' || club_id from public.preference
  union all select 'medal:' || registration_id || ':' || club_id from public.medal) x;"""


def _vai(actor):
    if actor == "anon":
        return "set local role anon;"
    uid = S4 if actor == "s4" else U[actor]
    return ("set local role authenticated; do $$ begin perform set_config('request.jwt.claim.sub', '%s', true); "
            "end $$;" % uid)


def _doc(pg, truoc, actor, cu):  # noqa: F811
    rc, out, err = pg.psql("begin; %s %s %s %s rollback;" % (truoc, CU if cu else "", _vai(actor), DOC))
    if rc != 0:
        assert "permission denied" in err, err   # chỉ lỗi quyền mới được coi là kết quả
        return "tu_choi"
    return out


@pytest.mark.parametrize("tinh_huong", list(TINH_HUONG))
def test_policy_moi_cho_dung_cac_dong_nhu_cu(pg, tinh_huong):  # noqa: F811
    truoc = TINH_HUONG[tinh_huong]
    for actor in ACTORS:
        moi, cu = _doc(pg, truoc, actor, False), _doc(pg, truoc, actor, True)
        assert moi == cu, "%s / %s: moi=%s cu=%s" % (tinh_huong, actor, moi, cu)


def test_bo_so_co_du_lieu_va_bat_duoc_sai_khac(pg):  # noqa: F811
    """Chống đỗ rỗng: các vai chính đọc được dòng, và một policy nới quyền thì bộ so thấy khác."""
    for actor in ("s1", "p1", "a1", "a2", "z1"):
        assert _doc(pg, "", actor, False).count("preference:") > 0, actor
    assert _doc(pg, "", "s2", False) != _doc(pg, "", "a1", False)
    ho = "drop policy preference_select on public.preference; create policy preference_select on public.preference for select to authenticated using (true);"
    assert _doc(pg, ho, "s2", False) != _doc(pg, "", "s2", False)
