#!/usr/bin/env bash
# GL4: dựng máy thử (Postgres 16 cục bộ + PostgREST bằng Docker + may_thu.py + `next start`). Chỉ dữ liệu MÔ PHỎNG.
#   bash web/scripts/gl4/chay.sh <thư mục tạm> [--khong-dung]     (--khong-dung: dùng lại bản `next build` đã có)
# Cần: root (cổng 443, /etc/hosts), Postgres 16 đang chạy, dockerd đang chạy, .venv có psycopg[binary] + openpyxl.
set -euo pipefail
TAM=$(mkdir -p "$1" && cd "$1" && pwd)
GOC=$(cd "$(dirname "$0")/../../.." && pwd)
grep -q 'clubmatch.gl4.test' /etc/hosts || echo '127.0.0.1 clubmatch.gl4.test auth.gl4.test api.gl4.test db.gl4.test' >> /etc/hosts
[ -f "$TAM/chung.pem" ] || openssl req -x509 -newkey rsa:2048 -nodes -days 3 -subj /CN=clubmatch.gl4.test \
  -addext 'subjectAltName=DNS:clubmatch.gl4.test,DNS:auth.gl4.test,DNS:api.gl4.test' -keyout "$TAM/khoa.pem" -out "$TAM/chung.pem" 2>/dev/null

P() { PGPASSWORD=gl4 psql -X -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres "$@"; }
su postgres -c "psql -q -c \"alter user postgres password 'gl4'\""
P -d postgres -c "drop database if exists gl4 with (force)" -c "create database gl4"
P -d gl4 -f "$GOC/web/neon/tests/stub_neon.sql"
for f in "$GOC"/web/neon/migrations/*.sql; do P -d gl4 -f "$f" >/dev/null; done
P -d gl4 -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname='authenticator') then create role authenticator login noinherit password 'gl4'; end if; end \$\$" \
  -c "grant anonymous, authenticated to authenticator"

export GL4_JWT_SECRET=khoa-jwt-gia-chi-dung-cho-may-thu-0123456789
docker rm -f gl4-rest >/dev/null 2>&1 || true
docker run -d --name gl4-rest --network host -e PGRST_DB_URI=postgres://authenticator:gl4@127.0.0.1:5432/gl4 \
  -e PGRST_DB_SCHEMAS=public -e PGRST_DB_ANON_ROLE=anonymous -e PGRST_JWT_SECRET="$GL4_JWT_SECRET" \
  -e PGRST_SERVER_PORT=3001 postgrest/postgrest:v12.2.3 >/dev/null

# Tắt đúng tiến trình lần trước do tập lệnh này mở.
for f in "$TAM"/may_thu.pid "$TAM"/next.pid; do [ -f "$f" ] && kill "$(cat "$f")" 2>/dev/null || true; done
sleep 1

export NEON_AUTH_BASE_URL=https://auth.gl4.test/neondb/auth
export NEON_AUTH_COOKIE_SECRET=khoa-cookie-gia-chi-dung-cho-may-thu-0123456789
export NEON_DATA_API_URL=https://auth.gl4.test/neondb/rest/v1
export DATABASE_URL=postgresql://may:thu@db.gl4.test/gl4
export NEXT_PUBLIC_SITE_URL=https://clubmatch.gl4.test
export NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
export TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
export CRON_SECRET=cron-gia-0123456789
export MA_DANG_NHAP_PEPPER=pepper-gia-chi-dung-cho-may-thu-0123456789
# Chứng chỉ máy thử ghép sau chứng chỉ sẵn có của máy (Turnstile thử gọi ra Cloudflare thật).
cat "${SSL_CERT_FILE:-/etc/ssl/certs/ca-certificates.crt}" "$TAM/chung.pem" >"$TAM/ca.pem"
export NODE_EXTRA_CA_CERTS="$TAM/ca.pem" SSL_CERT_FILE="$TAM/ca.pem"
export no_proxy="${no_proxy:-},.gl4.test" NO_PROXY="${NO_PROXY:-},.gl4.test"
export NODE_OPTIONS="${NODE_OPTIONS:-} --import=$GOC/web/scripts/gl4/truoc.mjs"

"$GOC/.venv/bin/python" "$GOC/web/scripts/dong_goi_dong_co.py" >/dev/null
if [ "${2:-}" != "--khong-dung" ]; then (cd "$GOC/web" && npx next build >"$TAM/build.log" 2>&1); fi
cd "$GOC/web"
nohup "$GOC/.venv/bin/python" -u scripts/gl4/may_thu.py "$TAM/chung.pem" "$TAM/khoa.pem" >"$TAM/may_thu.log" 2>&1 &
echo $! >"$TAM/may_thu.pid"
nohup node node_modules/next/dist/bin/next start -p 3000 >"$TAM/next.log" 2>&1 &
echo $! >"$TAM/next.pid"
for _ in $(seq 1 60); do curl -sf --noproxy '*' --cacert "$TAM/chung.pem" -o /dev/null https://clubmatch.gl4.test/robots.txt && break; sleep 1; done
curl -sS --noproxy '*' --cacert "$TAM/chung.pem" -o /dev/null -w 'trang chủ: %{http_code}\n' https://clubmatch.gl4.test/
