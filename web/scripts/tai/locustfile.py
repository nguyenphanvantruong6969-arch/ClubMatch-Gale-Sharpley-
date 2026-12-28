"""Thử quá sức bằng Locust, CHỈ trên máy cục bộ. Dữ liệu MÔ PHỎNG.

Chạy qua `KICH_BAN=do_locust bash scripts/tai/chay.sh` (do_locust.mjs dựng máy chủ rồi gọi Locust).
Mỗi người dùng là một học sinh: mở trang đăng ký, hỏi số chỗ, nộp phiếu; nghỉ 1 đến 3 giây giữa hai việc,
nhanh hơn người thật nhiều lần để tìm chỗ gãy.
"""
import itertools
import json
import os

from locust import FastHttpUser, between, events, task

TERM = "00000000-0000-4000-9000-000000000002"
HANH_DONG = os.environ.get("MA_HANH_DONG", "")
_SO = itertools.count()


def _id(nhom, i):
    return "00000000-0000-4000-9000-0000000%s%02d" % (nhom, i)


def _phieu(n):
    ra = []
    for d in (1, 2):
        clb = [_id("002", c) for c in range(1, 21) if 1 + c % 2 == d]
        chon = sorted(range(len(clb)), key=lambda i: (i * 7 + n) % len(clb))[:4]
        ra.append({"day_id": _id("001", d), "clubs": [clb[i] for i in chon], "medals": {}, "is_default": True})
    return ra


@events.test_start.add_listener
def _chi_may_cuc_bo(environment, **_):
    """Chặn bắn tải ra ngoài: Vercel cấm thử tải khi chưa được phép."""
    host = environment.host or ""
    if not host.startswith(("http://localhost:", "http://127.0.0.1:")):
        raise SystemExit("Chỉ được chạy với máy cục bộ, không phải %r" % host)


class HocSinh(FastHttpUser):
    wait_time = between(1, 3)

    def on_start(self):
        self.n = 1 + next(_SO) % 800
        self.cookie = {"cookie": "__Secure-neon-auth.session_token=%d" % self.n}
        self.mo_trang()

    @task(1)
    def mo_trang(self):
        with self.client.get("/s/tai", headers=self.cookie, name="mo trang", allow_redirects=False,
                             catch_response=True) as r:
            if r.status_code != 200 or "CLB 3" not in (r.text or ""):
                r.failure("mã %s" % r.status_code)

    @task(3)
    def hoi_cho(self):
        with self.client.get("/api/dang-ky/%s/cho" % TERM, headers=self.cookie, name="hoi so cho",
                             catch_response=True) as r:
            if r.status_code != 200 or '"ok":true' not in (r.text or ""):
                r.failure("mã %s" % r.status_code)

    @task(1)
    def nop(self):
        headers = dict(self.cookie, **{"next-action": HANH_DONG, "content-type": "text/plain;charset=UTF-8",
                                       "accept": "text/x-component", "origin": self.host})
        with self.client.post("/s/tai", data=json.dumps([TERM, _phieu(self.n), True]), headers=headers,
                              name="nop phieu", allow_redirects=False, catch_response=True) as r:
            if r.status_code != 200 or '"status":"submitted"' not in (r.text or ""):
                r.failure("mã %s %s" % (r.status_code, (r.text or "")[:120]))
