#!/usr/bin/env bash
# Launch the local game with a separate browser profile.
set -eu
game_dir="$(cd -- "$(dirname -- "$0")" && pwd -P)"
game_file="$game_dir/Afterburn.html"
die() {
  printf '%s\n' "$1" >&2
  if command -v kdialog >/dev/null; then kdialog --title AFTERBURN --sorry "$1"; fi
  exit 1
}
[[ -r "$game_file" ]] || die "Extract the whole Afterburn folder. Keep this launcher next to Afterburn.html."
# Escape spaces and special characters without depending on a particular locale.
file_uri() {
  local LC_ALL=C path="$1" i ch
  printf 'file://'
  for ((i=0;i<${#path};i++)); do
    ch="${path:i:1}"
    case "$ch" in
      [a-zA-Z0-9/._~-]) printf '%s' "$ch" ;;
      *) printf '%%%02X' "'$ch" ;;
    esac
  done
}
uri="$(file_uri "$game_file")"
opts=(--no-first-run --no-default-browser-check --start-fullscreen "--app=$uri")
if command -v flatpak >/dev/null; then
  for app in com.microsoft.Edge com.google.Chrome org.chromium.Chromium; do
    if flatpak info "$app" >/dev/null 2>&1; then
      profile="$HOME/.var/app/$app/config/afterburn-rebuild-game"
      exec flatpak run "--filesystem=$game_dir:ro" --filesystem=/run/udev:ro "$app" "--user-data-dir=$profile" "${opts[@]}"
    fi
  done
fi
for browser in microsoft-edge-stable google-chrome-stable google-chrome chromium chromium-browser; do
  if command -v "$browser" >/dev/null; then
    exec "$browser" "--user-data-dir=${XDG_CONFIG_HOME:-$HOME/.config}/afterburn-rebuild-game" "${opts[@]}"
  fi
done
die "Install Microsoft Edge, Google Chrome or Chromium from Discover in Desktop Mode, then launch AFTERBURN again. You can also open Afterburn.html directly in a browser."
