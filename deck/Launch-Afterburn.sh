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
# Background update. Each launch asks GitHub for the latest release. A newer,
# verified game file replaces this one in place, so saves stay with the same
# file URL. The running game finds update-status.js and offers a restart.
# Create .no-auto-update in this folder to turn this off.
update() {
  python3 -I - "$game_file" <<'AFTERBURN_UPDATE'
import hashlib, json, os, re, shutil, sys, tempfile, time, urllib.request
game = sys.argv[1]
folder = os.path.dirname(game)
def log(*a): print(time.strftime("%Y-%m-%d %H:%M:%S"), *a, flush=True)
def key(v): return tuple(int(x) for x in re.findall(r"\d+", v))
def info(data):
    head = data[:2000]
    ver = re.search(rb'name="afterburn-version" content="([0-9.]+)"', head)
    repo = re.search(rb'name="afterburn-repo" content="([\w.-]+/[\w.-]+)"', head)
    ok = b"afterburn-offline" in data[:1000] and b"<title>Afterburn</title>" in data[:1000]
    return ok, ver and ver[1].decode(), repo and repo[1].decode()
def get(url, limit, timeout):
    req = urllib.request.Request(url, headers={"User-Agent": "Afterburn-updater", "Accept": "application/vnd.github+json" if url.endswith("/releases/latest") else "application/octet-stream"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read(limit + 1)
    if len(body) > limit:
        raise ValueError("download too large: " + url)
    return body
def write(path, data):
    fd, tmp = tempfile.mkstemp(prefix=".afterburn-", dir=folder)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data); f.flush(); os.fsync(f.fileno())
        os.chmod(tmp, 0o644)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)
with open(game, "rb") as f:
    ok, current, repo = info(f.read(4096))
if not (ok and current and repo):
    log("No version or repository in", game, "- skipping"); sys.exit(0)
api = os.environ.get("AFTERBURN_UPDATE_API", "https://api.github.com")
release = json.loads(get(api + "/repos/%s/releases/latest" % repo, 4 << 20, 12))
latest = release["tag_name"].lstrip("vV")
if key(latest) <= key(current):
    log("Up to date at", current); sys.exit(0)
assets = {a["name"]: a["browser_download_url"] for a in release.get("assets", [])}
name = "Afterburn" ".html"
if name not in assets or name + ".sha256" not in assets:
    log("Release", latest, "has no game file - skipping"); sys.exit(0)
html = get(assets[name], 128 << 20, 120)
expected = get(assets[name + ".sha256"], 4096, 30).split()[0].decode().lower()
if hashlib.sha256(html).hexdigest() != expected:
    raise ValueError("Checksum mismatch for " + latest)
ok, version, _ = info(html)
if not ok or version != latest:
    raise ValueError("Release %s does not contain a matching game file" % latest)
stem = os.path.splitext(game)[0]
shutil.copyfile(game, stem + ".previous.html")
write(game, html)
write(os.path.join(folder, "update-status.js"), ("afterburnUpdate(%s)\n" % json.dumps({"version": latest, "from": current})).encode())
log("Updated", current, "->", latest)
AFTERBURN_UPDATE
}
log_dir="${XDG_DATA_HOME:-$HOME/.local/share}/Afterburn"
if [[ "${1:-}" == "--update" ]]; then
  update
  exit
fi
if [[ ! -e "$game_dir/.no-auto-update" ]] && command -v python3 >/dev/null; then
  mkdir -p "$log_dir"
  ( update >>"$log_dir/update.log" 2>&1 & )
fi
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
