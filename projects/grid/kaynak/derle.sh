#!/bin/sh
# GRID simülasyonunu derler ve projects/grid/ klasörüne koyar.
# Kullanım: sh projects/grid/kaynak/derle.sh /yol/grid   (npm ci yapılmış GRID deposu)
set -eu
SRC=$(cd "$(dirname "$0")" && pwd); OUT=$(dirname "$SRC"); GRID=$(cd "$1" && pwd)
rm -rf "$GRID/demo"; mkdir "$GRID/demo"
cp "$SRC"/*.ts "$SRC"/*.tsx "$SRC"/*.css "$SRC"/index.html "$GRID/demo/"
(cd "$GRID" && npx vite build --config demo/vite.config.ts)
rm -rf "$OUT/assets" "$OUT/index.html"
cp -R "$GRID/demo/dist/." "$OUT/"
rm -rf "$GRID/demo"
