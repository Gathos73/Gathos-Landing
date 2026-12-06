#!/usr/bin/env bash
# Run as root from the server's frontend Git checkout. Does not change Caddy.
set -euo pipefail
export PATH="/opt/gathos-dev/node-runtime/node_modules/node/bin:$PATH"
node -e 'if (Number(process.versions.node.split(".")[0]) !== 24) throw new Error("Install the isolated Node 24 runtime first")'
ref=${1:-origin/dev}
base=/srv/gathos-dev/web
env_file=/etc/gathos-dev-web.env
revision=$(git rev-parse "$ref^{commit}")
release="$base/releases/$(date -u +%Y%m%dT%H%M%SZ)-${revision:0:12}"
previous=$(readlink -f "$base/current" || true)
test -r "$env_file"
mkdir -p "$release"
git archive "$revision" | tar -x -C "$release"
cd "$release"
npm ci
npm run test:unit
npm run test:service-worker
set -a
source "$env_file"
set +a
export NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
export NODE_OPTIONS="--max-old-space-size=2048 --dns-result-order=ipv4first --no-network-family-autoselection"
npm run build -- --webpack
cp -a .next/static .next/standalone/.next/static
cp -a public .next/standalone/public
mkdir -p .next/standalone/.next/cache
chmod -R a+rX "$release"
install -m 0644 deploy/gathos-dev-web.service /etc/systemd/system/gathos-dev-web.service
ln -s "$release" "$base/current.next"
mv -Tf "$base/current.next" "$base/current"
systemctl daemon-reload
systemctl enable gathos-dev-web.service
systemctl restart gathos-dev-web.service
for attempt in {1..30}; do
  if curl --fail --silent -o /dev/null -H 'Host: dev.gathos.com' http://127.0.0.1:3102/dashboard/login; then
    printf 'Deployed %s to %s\n' "$revision" "$release"
    exit 0
  fi
  sleep 1
done
if [[ -n "$previous" ]]; then
  ln -s "$previous" "$base/current.rollback"
  mv -Tf "$base/current.rollback" "$base/current"
  systemctl restart gathos-dev-web.service
else
  systemctl stop gathos-dev-web.service
fi
printf 'Frontend health check failed; restored previous service target.\n' >&2
exit 1
