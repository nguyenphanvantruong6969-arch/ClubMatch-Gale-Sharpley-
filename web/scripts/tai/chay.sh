#!/usr/bin/env bash
# GL6: dựng Postgres cục bộ (đủ migration) + PostgREST (Docker), nạp dữ liệu MÔ PHỎNG, rồi đo tải. Chạy từ thư mục web/.
#   bash scripts/tai/chay.sh            đo với bản dựng đang có trong .next
#   BUILD=1 bash scripts/tai/chay.sh    build lại trước
#   TRE_MS=15 bash scripts/tai/chay.sh  cộng 15 ms vào mỗi lời gọi Data API
#   KICH_BAN=do_bo_dem ...              QM1-a: chỉ đo bộ đếm chỗ
#   GIU=1 ...                           giữ Postgres lại (để EXPLAIN), in cách kết nối
set -euo pipefail
cd "$(dirname "$0")/../.."
PGBIN=$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)
D=$(mktemp -d /tmp/taipg.XXXXXX); chmod 755 "$D"
CHU=""; if [ "$(id -u)" = 0 ]; then chown postgres "$D"; CHU="runuser -u postgres --"; fi
CT=tai-postgrest-$$
don() { docker rm -f "$CT" >/dev/null 2>&1 || true; [ -n "${GIU:-}" ] || { $CHU "$PGBIN/pg_ctl" -D "$D/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$D"; }; }
trap don EXIT
$CHU "$PGBIN/initdb" -D "$D/data" -A trust >/dev/null
$CHU "$PGBIN/pg_ctl" -D "$D/data" -o "-p 55432 -c listen_addresses=127.0.0.1 -k $D" -w -l "$D/log" start >/dev/null
P="psql -X -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 55432 -U postgres"
$P -d postgres -c "create database tai" >/dev/null
export PGOPTIONS="-c client_min_messages=warning"
for f in neon/tests/stub_neon.sql neon/migrations/*.sql; do $P -d tai -f "$f" >/dev/null; done
[ -z "${SQL_THEM:-}" ] || $P -d tai -f "$SQL_THEM" >/dev/null
$P -d tai -f scripts/tai/du_lieu.sql >/dev/null
$P -d tai -c "create role authenticator login noinherit; grant authenticated, anonymous to authenticator;" >/dev/null
docker run -d --name "$CT" --network host -e PGRST_DB_URI=postgres://authenticator@127.0.0.1:55432/tai -e PGRST_DB_SCHEMAS=public \
  -e PGRST_DB_ANON_ROLE=anonymous -e PGRST_JWT_SECRET=bi-mat-jwt-chi-dung-khi-do-tai-0123456789 -e PGRST_JWT_ROLE_CLAIM_KEY=.role \
  -e PGRST_DB_POOL=10 -e PGRST_SERVER_PORT=55433 postgrest/postgrest:v12.2.3 >/dev/null
for _ in $(seq 1 40); do curl -sf -o /dev/null http://127.0.0.1:55433/ && break; sleep 0.5; done
[ -z "${BUILD:-}" ] || npx next build >/dev/null
node "scripts/tai/${KICH_BAN:-do_tai}.mjs"
[ -z "${GIU:-}" ] || echo "Postgres còn chạy: psql -h 127.0.0.1 -p 55432 -U postgres tai   (thư mục $D)"
