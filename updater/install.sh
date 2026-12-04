#!/bin/sh
set -eu

VERSION="${1:-}"
ROOT="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

echo "$VERSION" | grep -Eq '^[0-9]+(\.[0-9]+){1,3}([._-][A-Za-z0-9]+)?$'
[ -f "$ROOT/www/vpn/index.html" ]
[ -f "$ROOT/www/vpn/style.css" ]
[ -f "$ROOT/www/vpn/app.js" ]
[ -f "$ROOT/www/cgi-bin/vpn" ]
[ -f "$ROOT/updater/vpnsonic-update" ]

mkdir -p /www/vpn /www/cgi-bin
cp "$ROOT/www/vpn/index.html" /www/vpn/index.html
cp "$ROOT/www/vpn/style.css" /www/vpn/style.css
cp "$ROOT/www/vpn/app.js" /www/vpn/app.js
cp "$ROOT/www/cgi-bin/vpn" /www/cgi-bin/vpn
cp "$ROOT/updater/vpnsonic-update" /usr/bin/vpnsonic-update

sed -i 's/\r$//' \
  /www/vpn/index.html \
  /www/vpn/style.css \
  /www/vpn/app.js \
  /www/cgi-bin/vpn \
  /usr/bin/vpnsonic-update
chmod 755 /www/cgi-bin/vpn /usr/bin/vpnsonic-update

if [ -f "$ROOT/migrate.sh" ]; then
  sh "$ROOT/migrate.sh" "$VERSION"
fi

printf '%s\n' "$VERSION" > /etc/vpnsonic-version
sync
/etc/init.d/uhttpd restart
