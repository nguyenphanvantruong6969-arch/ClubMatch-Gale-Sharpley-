"""GL4: máy nền cho một học kỳ chạy thử trên bản dựng thật (`next build` + `next start`), không đụng Neon.

Gồm: Postgres cục bộ nạp toàn bộ migration · PostgREST thật (cùng loại với Data API của Neon) · Neon Auth GIẢ
(phiên trong bộ nhớ, mã OTP đọc ở /__otp) · cầu SQL cho kết nối dịch vụ (`@neondatabase/serverless`) · ba hàm Python
của Vercel. Tất cả sau một cổng HTTPS tự ký. Dữ liệu MÔ PHỎNG; không gửi thư, không gọi ra ngoài.

    python web/scripts/gl4/may_that.py <thư mục làm việc> <tệp chạy postgrest>

Cần: Postgres 16 (initdb, psql), `pip install psycopg[binary]`, PostgREST >= 12. Chạy tới khi bị dừng.
"""
import base64
import hashlib
import hmac
import importlib.util
import json
import os
import secrets
import shutil
import ssl
import subprocess
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.request
import uuid
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import psycopg
from psycopg import pq

GOC = Path(__file__).resolve().parents[3]
WEB = GOC / "web"
NEON = WEB / "neon"
THU_MUC = Path(sys.argv[1]).resolve()
POSTGREST = Path(sys.argv[2]).resolve()
CONG, CONG_REST = 4443, 4444
BI_MAT = secrets.token_hex(32)  # sinh mới mỗi lần chạy thử
PHIEN_COOKIE = "__Secure-neon-auth.session_token"
PY_HAM = {"/api/phan_bo/chay": "phan_bo/chay.py", "/api/phan_bo/goi_y_chi_tieu": "phan_bo/goi_y_chi_tieu.py",
          "/api/so_nhap/xuat": "so_nhap/xuat.py"}

phien: dict[str, str] = {}   # token -> user id
otp: dict[str, str] = {}     # email -> mã
nhat_ky: list[str] = []
TAO = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def chay(*a, **kw):
    return subprocess.run([str(x) for x in a], check=True, capture_output=True, text=True, **kw)


def dung_postgres() -> str:
    """Cụm Postgres mới trong THU_MUC; trả thư mục socket. Root thì chạy bằng người dùng `postgres`."""
    bin_ = sorted(Path("/usr/lib/postgresql").glob("*/bin"), reverse=True)[0]
    nen = Path("/tmp") / ("gl4pg" + secrets.token_hex(4))   # đường socket phải ngắn
    nen.mkdir(mode=0o755)
    tien = []
    if os.geteuid() == 0:
        shutil.chown(nen, user="postgres")
        tien = ["runuser", "-u", "postgres", "--"]
    chay(*tien, bin_ / "initdb", "-D", nen / "data", "-A", "trust")
    chay(*tien, bin_ / "pg_ctl", "-D", nen / "data", "-o", f"-k {nen} -c listen_addresses=''", "-w", "-l", nen / "log", "start")
    return str(nen)


def nap(sock: str):
    env = dict(os.environ, PGHOST=sock, PGUSER="postgres", PGOPTIONS="-c client_min_messages=warning")
    chay("psql", "-X", "-q", "-d", "postgres", "-c", "create database gl4", env=env)
    for f in [NEON / "tests" / "stub_neon.sql", *sorted((NEON / "migrations").glob("*.sql"))]:
        chay("psql", "-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", "gl4", "-f", f, env=env)
    chay("psql", "-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", "gl4", "-c",
         "create role authenticator login noinherit; grant anonymous, authenticated, service_role to authenticator;", env=env)


def b64(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def jwt(uid: str, email: str) -> str:
    dau = b64(b'{"alg":"HS256","typ":"JWT"}')
    than = b64(json.dumps({"sub": uid, "email": email, "role": "authenticated", "exp": int(time.time()) + 900}).encode())
    return f"{dau}.{than}." + b64(hmac.new(BI_MAT.encode(), f"{dau}.{than}".encode(), hashlib.sha256).digest())


def dung_mat_khau(mat_khau: str, luu: str) -> bool:
    """Cùng định dạng Better Auth mà `lib/ma_ca_nhan/mat_khau.ts` ghi."""
    salt, khoa = luu.split(":", 1)
    thu = hashlib.scrypt(unicodedata.normalize("NFKC", mat_khau).encode(), salt=salt.encode(), n=16384, r=16, p=1,
                         maxmem=128 * 16384 * 16 * 2, dklen=64)
    return hmac.compare_digest(thu.hex(), khoa)


class May:
    sock = ""

    @classmethod
    def db(cls):
        return psycopg.connect(host=cls.sock, user="postgres", dbname="gl4", autocommit=True)


def sql_dich_vu(than: dict) -> dict:
    """Giao thức HTTP của Neon: trả ô dạng chữ thô, dòng dạng mảng. Giao dịch như máy chủ thật."""
    lo = than.get("queries") or [than]
    kq = []
    with May.db() as c:
        pg = c.pgconn

        def chay_1(q, ts):
            r = pg.exec_params(q.encode(), [None if p is None else (p if isinstance(p, str) else json.dumps(p)).encode() for p in ts])
            if r.status not in (pq.ExecStatus.TUPLES_OK, pq.ExecStatus.COMMAND_OK):
                raise RuntimeError(r.error_message.decode())
            cot = [{"name": r.fname(i).decode(), "dataTypeID": r.ftype(i)} for i in range(r.nfields)]
            dong = [[None if r.get_value(i, j) is None else r.get_value(i, j).decode() for j in range(r.nfields)]
                    for i in range(r.ntuples)]
            return {"fields": cot, "rows": dong, "rowCount": r.ntuples, "command": "SELECT", "rowAsArray": True}

        chay_1("begin", [])
        try:
            kq = [chay_1(x["query"], x.get("params") or []) for x in lo]
            chay_1("commit", [])
        except Exception:
            chay_1("rollback", [])
            raise
    return {"results": kq} if "queries" in than else kq[0]


class Xu(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def tra(self, ma, than, header=()):
        b = than if isinstance(than, bytes) else json.dumps(than).encode()
        self.send_response(ma)
        self.send_header("Content-Type", "application/json")
        for k, v in header:
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def nguoi(self):
        ck = SimpleCookie()
        ck.load(self.headers.get("Cookie") or "")
        t = ck[PHIEN_COOKIE].value if PHIEN_COOKIE in ck else ""
        uid = phien.get(t)
        if not uid:
            return None
        with May.db() as c:
            r = c.execute('select email, coalesce(name, \'\'), "emailVerified" from neon_auth."user" where id = %s', (uid,)).fetchone()
        return r and {"token": t, "id": uid, "email": r[0] or "", "name": r[1], "emailVerified": r[2]}

    def dang_nhap(self, uid, email):
        t = secrets.token_hex(24)
        phien[t] = str(uid)
        cookie = f"{PHIEN_COOKIE}={t}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax"
        return self.tra(200, {"token": t, "user": {"id": str(uid), "email": email, "name": "", "emailVerified": True},
                              "redirect": False}, [("Set-Cookie", cookie)])

    def auth(self, duong, b):
        if duong == "/get-session":
            u = self.nguoi()
            if not u:
                return self.tra(200, b"null")
            het = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() + 86400))
            return self.tra(200, {"session": {"id": str(uuid.uuid5(uuid.NAMESPACE_OID, u["token"])), "userId": u["id"],
                                              "token": u["token"], "expiresAt": het,
                                              "createdAt": TAO, "updatedAt": TAO},
                                  "user": {**{k: u[k] for k in ("id", "email", "name", "emailVerified")}, "createdAt": TAO, "updatedAt": TAO}})
        if duong == "/token":
            u = self.nguoi()
            return self.tra(200, {"token": jwt(u["id"], u["email"])}) if u else self.tra(401, {})
        if duong == "/email-otp/send-verification-otp":
            otp[b["email"].lower()] = f"{secrets.randbelow(10 ** 6):06d}"
            return self.tra(200, {"success": True})
        if duong == "/sign-in/email-otp":
            email = b["email"].lower()
            if not otp.get(email) or otp.pop(email) != b.get("otp"):
                return self.tra(400, {"code": "INVALID_OTP", "message": "Invalid OTP"})
            with May.db() as c:
                r = c.execute('insert into neon_auth."user" (email, name, "emailVerified") values (%s, \'\', true) '
                              'on conflict (email) do update set "emailVerified" = true returning id', (email,)).fetchone()
            return self.dang_nhap(r[0], email)
        if duong == "/sign-in/email":
            with May.db() as c:
                r = c.execute('select u.id, a.password from neon_auth."user" u join neon_auth.account a on a."userId" = u.id '
                              "where lower(u.email) = lower(%s) and a.password is not null", (b.get("email"),)).fetchone()
            if not r or not dung_mat_khau(b.get("password", ""), r[1]):
                return self.tra(401, {"code": "INVALID_EMAIL_OR_PASSWORD", "message": "Invalid email or password"})
            return self.dang_nhap(r[0], b["email"])
        if duong == "/sign-out":
            u = self.nguoi()
            if u:
                phien.pop(u["token"], None)
            return self.tra(200, {"success": True}, [("Set-Cookie", f"{PHIEN_COOKIE}=; Path=/; Max-Age=0; Secure")])
        nhat_ky.append(f"auth chua co: {duong}")
        return self.tra(404, {})

    def chuyen(self, url, than):
        giu = ("authorization", "content-type", "prefer", "accept", "range", "content-profile", "accept-profile")
        h = {k: v for k, v in self.headers.items() if k.lower() in giu}
        req = urllib.request.Request(url, data=than or None, headers=h, method=self.command)
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                ma, b, ct = r.status, r.read(), r.headers.get("Content-Range")
        except urllib.error.HTTPError as e:
            ma, b, ct = e.code, e.read(), None
        if ma >= 400:
            nhat_ky.append(f"{ma} {self.command} {self.path.split('?')[0]} {b[:200].decode('utf-8', 'replace')}")
        return self.tra(ma, b, [("Content-Range", ct)] if ct else [])

    def xu_li(self):
        than = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        duong = self.path.split("?")[0]
        try:
            if duong.startswith("/neondb/auth/"):
                return self.auth(duong[len("/neondb/auth"):], json.loads(than or b"{}"))
            if duong.startswith("/neondb/rest/v1/"):
                return self.chuyen(f"http://127.0.0.1:{CONG_REST}/" + self.path[len("/neondb/rest/v1/"):], than)
            if duong == "/sql":
                return self.tra(200, sql_dich_vu(json.loads(than)))
            if duong in PY_HAM:
                return self.chuyen(f"http://127.0.0.1:{CONG_PY[duong]}{duong}", than)
            if duong == "/__otp":
                return self.tra(200, {"otp": otp.get(self.path.split("email=")[-1].lower())})
            if duong == "/__loi":
                return self.tra(200, nhat_ky)
            return self.tra(404, {})
        except Exception as e:  # noqa: BLE001 - máy giả: ghi lại rồi trả lỗi như máy chủ thật
            nhat_ky.append(f"loi may: {duong} {e}"[:400])
            return self.tra(400, {"message": str(e)[:300]})

    do_GET = do_POST = do_PATCH = do_DELETE = do_PUT = do_HEAD = xu_li


CONG_PY: dict[str, int] = {}


def mo_ham_python():
    chay(sys.executable, WEB / "scripts" / "dong_goi_dong_co.py", cwd=WEB)
    for i, (duong, tep) in enumerate(PY_HAM.items()):
        spec = importlib.util.spec_from_file_location("ham_" + Path(tep).stem, WEB / "api" / tep)
        m = importlib.util.module_from_spec(spec)
        sys.path.insert(0, str(spec.origin).rsplit("/", 1)[0])
        spec.loader.exec_module(m)
        CONG_PY[duong] = 4450 + i
        may = ThreadingHTTPServer(("127.0.0.1", 4450 + i), m.handler)
        threading.Thread(target=may.serve_forever, daemon=True).start()


def main():
    THU_MUC.mkdir(parents=True, exist_ok=True)
    May.sock = dung_postgres()
    nap(May.sock)
    khoa, chung = THU_MUC / "khoa.pem", THU_MUC / "chung.pem"
    chay("openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=localhost",
         "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1", "-keyout", khoa, "-out", chung)
    os.environ["SSL_CERT_FILE"] = str(chung)
    os.environ["NEON_DATA_API_URL"] = f"https://localhost:{CONG}/neondb/rest/v1"
    env = dict(os.environ, PGRST_DB_URI=f"postgresql:///gl4?host={May.sock}&user=authenticator",
               PGRST_DB_SCHEMAS="public", PGRST_DB_ANON_ROLE="anonymous", PGRST_JWT_SECRET=BI_MAT,
               PGRST_SERVER_PORT=str(CONG_REST), PGRST_SERVER_HOST="127.0.0.1")
    subprocess.Popen([str(POSTGREST)], env=env, stdout=(THU_MUC / "postgrest.log").open("w"), stderr=subprocess.STDOUT)
    mo_ham_python()
    may = ThreadingHTTPServer(("127.0.0.1", CONG), Xu)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(chung, khoa)
    may.socket = ctx.wrap_socket(may.socket, server_side=True)
    (THU_MUC / "pghost").write_text(May.sock)
    print("SAN SANG", May.sock, flush=True)
    may.serve_forever()


if __name__ == "__main__":
    main()
