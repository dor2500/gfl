#!/bin/sh
# GFL launcher inside the Flatpak sandbox.
# zypak-wrapper (from the Electron BaseApp) gives Chromium a working sandbox,
# so --no-sandbox is NOT needed here.
export TMPDIR="${XDG_RUNTIME_DIR}/app/${FLATPAK_ID}"
export CHROME_DESKTOP=com.dor2500.gfl.desktop

# With --socket=fallback-x11 there is no X server when a Wayland socket exists,
# so Electron must be told to use Wayland (its "auto" hint only trusts
# XDG_SESSION_TYPE, which is often unset). GFL_FORCE_X11=1 opts out.
FLAGS=""
WL="${WAYLAND_DISPLAY:-wayland-0}"
case "$WL" in /*) WL_SOCK="$WL" ;; *) WL_SOCK="${XDG_RUNTIME_DIR}/${WL}" ;; esac
if [ "${GFL_FORCE_X11:-0}" != "1" ] && [ -S "$WL_SOCK" ]; then
  FLAGS="--ozone-platform=wayland --enable-features=WaylandWindowDecorations --enable-wayland-ime"
elif [ -n "${DISPLAY}" ]; then
  FLAGS="--ozone-platform=x11"
fi

exec zypak-wrapper /app/gfl/electron ${FLAGS} "$@"
