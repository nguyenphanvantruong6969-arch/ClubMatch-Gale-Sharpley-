#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GL4: máy thử cục bộ để `next start` THẬT đi trọn một học kỳ trên Postgres THẬT (RLS, hàm SQL), dữ liệu MÔ PHỎNG.

Thật:  bản dựng Next, Postgres 16 + mọi migration, PostgREST (đóng vai Data API), ba hàm Python trong web/api/.
Đóng thế: Neon Auth (đăng nhập, ký JWT HS256 thay EdDSA), cửa SQL qua HTTPS của Neon (`/sql`), đầu TLS kiểu Vercel.
Không gửi thư, không gọi Neon. Chạy bằng web/scripts/gl4/chay.sh.
"""

import base64
import hashlib
import hmac
import http.client
import importlib
import json
import os
import ssl
import sys
import threading
import time
import unicodedata
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import psycopg
from psycopg import pq

WEB = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DB = os.environ.get("GL4_DB", "host=127.0.0.1 port=5432 dbname=gl4 user=postgres password=gl4")
JWT_BI_MAT = os.environ["GL4_JWT_SECRET"]
NEXT = ("127.0.0.1", int(os.environ.get("GL4_NEXT_PORT", "3000")))
REST = ("127.0.0.1", int(os.environ.get("GL4_REST_PORT", "3001")))
OTP = "135790"  # mã đăng nhập giả: không có thư nào được gửi
COOKIE = "__Secure-neon-auth.session_token"
HAM_PYTHON = {"/api/phan_bo/chay": "phan_bo/chay", "/api/phan_bo/goi_y_chi_tieu": "phan_bo/goi_y_chi_tieu",
              "/api/so_nhap/xuat": "so_nhap/xuat", "/api/engine/run": "engine/run"}


def b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def jwt(uid, email):
    dau = b64(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
    than = b64(json.dumps({"sub": uid, "email": email, "role": "authenticated", "exp": int(time.time()) + 900}).encode())
    return "%s.%s.%s" % (dau, than, b64(hmac.new(JWT_BI_MAT.encode(), ("%s.%s" % (dau, than)).encode(), hashlib.sha256).digest()))


def db(sql, tham=()):
    with psycopg.connect(DB, autocommit=True) as c, psycopg.RawCursor(c) as cur:
        cur.execute(sql, tham)
        return cur.fetchall() if cur.description else []


def khop_mat_khau(mat_khau, bam):
    muoi, khoa = bam.split(":")
    thu = hashlib.scrypt(unicodedata.normalize("NFKC", mat_khau).encode(), salt=muoi.encode(), n=16384, r=16, p=1,
                         dklen=64, maxmem=128 * 16384 * 16 * 2)
    return hmac.compare_digest(thu.hex(), khoa)


class Cong(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    # ---------------------------------------------------------------- khung chung
    def _than(self):
        return self.rfile.read(int(self.headers.get("Content-Length") or 0))

    def _tra(self, ma, v, them=()):
        b = json.dumps(v).encode()
        self.send_response(ma)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        for k, x in them:
            self.send_header(k, x)
        self.end_headers()
        self.wfile.write(b)

    def _chuyen(self, noi, duong, them=None):
        than = self._than()
        c = http.client.HTTPConnection(*noi, timeout=90)
        bo = {"connection", "content-length", "transfer-encoding", "keep-alive"}
        h = {k: v for k, v in self.headers.items() if k.lower() not in bo}
        h.update(them or {})
        h["Content-Length"] = str(len(than))
        c.request(self.command, duong, body=than, headers=h)
        r = c.getresponse()
        du = r.read()
        self.send_response(r.status)
        for k, v in r.getheaders():
            if k.lower() not in bo:
                self.send_header(k, v)
        self.send_header("Content-Length", str(len(du)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(du)
        c.close()

    def _dieu_phoi(self):
        chu = (self.headers.get("Host") or "").split(":")[0]
        duong = self.path.split("?")[0]
        try:
            if chu.startswith("api."):
                return self._sql()
            if chu.startswith("auth."):
                if "/rest/v1/" in self.path:
                    return self._chuyen(REST, self.path.split("/rest/v1", 1)[1])
                return self._xac_thuc(duong.split("/auth/", 1)[-1])
            if duong in HAM_PYTHON:
                return self._chuyen(("127.0.0.1", CONG_PY[duong]), self.path)
            return self._chuyen(NEXT, self.path, {"x-forwarded-proto": "https", "x-forwarded-for": "203.0.113.7"})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:  # lỗi của máy thử phải nhìn thấy, không được lẫn với lỗi của web
            sys.stderr.write("MAY_THU_LOI %s %s: %r\n" % (self.command, self.path, e))
            try:
                self._tra(500, {"message": "may_thu"})
            except OSError:
                pass

    do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = do_HEAD = do_OPTIONS = _dieu_phoi

    # ---------------------------------------------------------------- Neon Auth đóng thế
    def _nguoi_dang_nhap(self):
        for phan in (self.headers.get("Cookie") or "").split(";"):
            k, _, v = phan.strip().partition("=")
            if k == COOKIE:
                r = db('select u.id::text, u.email, u.name, s."expiresAt", s.id::text from neon_auth.session s '
                       'join neon_auth."user" u on u.id = s."userId" where s.token = $1 and s."expiresAt" > now()', (v,))
                if r:
                    return r[0], v
        return None, None

    def _phien_moi(self, uid):
        token = uuid.uuid4().hex + uuid.uuid4().hex
        db('insert into neon_auth.session ("userId", token) values ($1::uuid, $2)', (uid, token))
        return [("Set-Cookie", "%s=%s; Path=/; Max-Age=604800; Secure; HttpOnly; SameSite=Lax" % (COOKIE, token))]

    def _xac_thuc(self, viec):
        than = self._than()
        d = json.loads(than or b"{}")
        nguoi, token = self._nguoi_dang_nhap()
        luc = datetime.now(timezone.utc).isoformat()
        if viec == "get-session":
            if not nguoi:
                return self._tra(200, None)
            uid, email, ten, het, sid = nguoi
            return self._tra(200, {"session": {"id": sid, "userId": uid, "token": token, "expiresAt": het.isoformat(), "createdAt": luc, "updatedAt": luc},
                                   "user": {"id": uid, "email": email, "name": ten or "", "emailVerified": True, "createdAt": luc, "updatedAt": luc}})
        if viec == "token":
            return self._tra(200, {"token": jwt(nguoi[0], nguoi[1])}) if nguoi else self._tra(401, {"message": "no session"})
        if viec == "email-otp/send-verification-otp":
            return self._tra(200, {"success": True})
        if viec == "sign-in/email-otp":
            if d.get("otp") != OTP:
                return self._tra(400, {"code": "INVALID_OTP", "message": "Invalid OTP"})
            email = str(d.get("email", "")).lower()
            r = db('select id::text from neon_auth."user" where lower(email) = $1', (email,))
            uid = r[0][0] if r else db('insert into neon_auth."user" (email, name, "emailVerified") values ($1, \'\', true) returning id::text', (email,))[0][0]
            return self._tra(200, {"token": "x", "user": {"id": uid, "email": email}}, self._phien_moi(uid))
        if viec == "sign-in/email":
            r = db('select u.id::text, a.password from neon_auth."user" u join neon_auth.account a on a."userId" = u.id '
                   "where lower(u.email) = $1 and a.\"providerId\" = 'credential'", (str(d.get("email", "")).lower(),))
            if not r or not khop_mat_khau(str(d.get("password", "")), r[0][1]):
                return self._tra(401, {"code": "INVALID_EMAIL_OR_PASSWORD", "message": "Invalid email or password"})
            return self._tra(200, {"token": "x", "user": {"id": r[0][0], "email": d["email"]}, "redirect": False}, self._phien_moi(r[0][0]))
        if viec == "sign-out":
            if token:
                db("delete from neon_auth.session where token = $1", (token,))
            return self._tra(200, {"success": True}, [("Set-Cookie", "%s=; Path=/; Max-Age=0; Secure; HttpOnly" % COOKIE)])
        sys.stderr.write("MAY_THU_LOI chưa đóng thế auth/%s\n" % viec)
        return self._tra(404, {"message": viec})

    # ---------------------------------------------------------------- cửa SQL qua HTTPS của Neon
    def _sql(self):
        d = json.loads(self._than())
        lo = d.get("queries")
        kq = []
        try:
            with psycopg.connect(DB) as c:
                for q in (lo or [d]):
                    with psycopg.RawCursor(c) as cur:
                        cur.execute(q["query"], [p if p is None or isinstance(p, str) else json.dumps(p) for p in q.get("params", [])])
                        kq.append(_ket_qua(cur))
        except psycopg.Error as e:
            sys.stderr.write("SQL_LOI %s %s\n" % (e.sqlstate, e))
            return self._tra(400, {"code": e.sqlstate, "message": str(e)})
        return self._tra(200, {"results": kq} if lo else kq[0])


def _ket_qua(cur):
    r = cur.pgresult
    cot, dong = [], []
    if r is not None and r.status == pq.ExecStatus.TUPLES_OK:
        cot = [{"name": r.fname(i).decode(), "dataTypeID": r.ftype(i)} for i in range(r.nfields)]
        for h in range(r.ntuples):
            o = [r.get_value(h, i) for i in range(r.nfields)]
            dong.append([None if v is None else v.decode() for v in o])
    lenh = (cur.statusmessage or "").split(" ")[0]
    return {"command": lenh, "rowCount": max(cur.rowcount, 0), "fields": cot, "rows": dong, "rowAsArray": True}


def _chay(server):
    threading.Thread(target=server.serve_forever, daemon=True).start()


CONG_PY = {}


def main():
    cert, khoa = sys.argv[1], sys.argv[2]
    sys.path[:0] = [os.path.join(WEB, "api", "so_nhap"), os.path.join(WEB, "api", "phan_bo"), os.path.join(WEB, "api", "engine")]
    for duong, tep in HAM_PYTHON.items():
        s = ThreadingHTTPServer(("127.0.0.1", 0), importlib.import_module(tep.split("/")[1]).handler)
        CONG_PY[duong] = s.server_address[1]
        _chay(s)
    server = ThreadingHTTPServer(("127.0.0.1", 443), Cong)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    ctx.load_cert_chain(cert, khoa)
    server.socket = ctx.wrap_socket(server.socket, server_side=True, do_handshake_on_connect=False)
    print("may_thu sẵn sàng trên 443", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
