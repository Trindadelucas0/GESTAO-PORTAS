#!/usr/bin/env bash
set -euo pipefail

SOURCE="/opt/actions-runner/GESTAO-PORTAS/_work/GESTAO-PORTAS/GESTAO-PORTAS"
APP="/root/PROJETOS/gestao-portas"
WEB="$APP/web"
BACKUPS="$APP/backups"
CONTAINER="gestaoportas-pg"
DATABASE="systemorc"
DATABASE_USER="gestaoportas"
SERVICE="gestao-portas"

test -f "$SOURCE/web/package-lock.json"
test -f "$WEB/.env"
mkdir -p "$BACKUPS"

stamp="$(date +%Y%m%d-%H%M%S)"
backup="$BACKUPS/pre-deploy-$stamp.sql.gz"
docker exec "$CONTAINER" pg_dump -U "$DATABASE_USER" -d "$DATABASE" | gzip > "$backup"
gzip -t "$backup"
test "$(stat -c %s "$backup")" -gt 1000

rsync -a --delete \
  --exclude=.git \
  --exclude=.env \
  --exclude=.next \
  --exclude=node_modules \
  --exclude=backups \
  "$SOURCE/" "$APP/"

cd "$WEB"
npm ci --foreground-scripts
npx prisma generate
npx prisma migrate deploy
npm run build
pm2 restart "$SERVICE"
pm2 save

for attempt in {1..15}; do
  if curl -fsS http://127.0.0.1:3700/api/health | grep -q '"ok":true'; then
    echo "Deploy concluído; backup: $backup"
    exit 0
  fi
  sleep 2
done

echo "O serviço reiniciou, mas a verificação de saúde falhou." >&2
exit 1
