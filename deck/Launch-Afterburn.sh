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
# Updates. Each launch asks GitHub for the latest release in the background.
# A newer, verified game file replaces this one in place, so saves stay with
# the same file URL, and the running game offers a restart. While the game
# runs, a helper on 127.0.0.1 lets Settings > Developer list and install any
# release. Installing an older one pins it until automatic updates resume.
# Create .no-auto-update in this folder to turn automatic updates off.
LAUNCHER_VERSION="@AFTERBURN_VERSION@"
tool() {
  python3 -I - "$game_file" "$launcher" "$LAUNCHER_VERSION" "$@" <<'AFTERBURN_TOOL'
import fcntl, hashlib, hmac, http.server, json, os, re, secrets, sys, tempfile, threading, time, urllib.parse, urllib.request
game, launcher, launcher_version, cmd, *args = sys.argv[1:]
folder = os.path.dirname(game)
PIN, OFF = os.path.join(folder, ".pinned-version"), os.path.join(folder, ".no-auto-update")
API = os.environ.get("AFTERBURN_UPDATE_API", "https://api.github.com")
GAME_ASSET, LAUNCH_ASSET = "Afterburn" ".html", "Launch-Afterburn.sh"
def log(*a): print(time.strftime("%Y-%m-%d %H:%M:%S"), *a, flush=True)
def key(v): return tuple(int(x) for x in re.findall(r"\d+", v or "0"))
def info(data):
    head = data[:2000]
    ver = re.search(rb'name="afterburn-version" content="([0-9.]+)"', head)
    repo = re.search(rb'name="afterburn-repo" content="([\w.-]+/[\w.-]+)"', head)
    ok = b"afterburn-offline" in data[:1000] and b"<title>Afterburn</title>" in data[:1000]
    return ok, ver and ver[1].decode(), repo and repo[1].decode()
def current():
    with open(game, "rb") as f:
        return info(f.read(4096))
def read(path):
    try:
        with open(path) as f: return f.read().strip()
    except OSError: return ""
def get(url, limit, timeout):
    api = url.startswith(API)
    req = urllib.request.Request(url, headers={"User-Agent": "Afterburn-updater", "Accept": "application/vnd.github+json" if api else "application/octet-stream"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read(limit + 1)
    if len(body) > limit:
        raise ValueError("download too large: " + url)
    return body
def write(path, data, mode=0o644):
    fd, tmp = tempfile.mkstemp(prefix=".afterburn-", dir=os.path.dirname(path))
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data); f.flush(); os.fsync(f.fileno())
        os.chmod(tmp, mode)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)
def releases(repo):
    out = []
    for r in json.loads(get(API + "/repos/%s/releases?per_page=40" % repo, 8 << 20, 15)):
        names = {a["name"]: a["browser_download_url"] for a in r.get("assets", [])}
        if r.get("draft") or GAME_ASSET not in names or GAME_ASSET + ".sha256" not in names:
            continue
        out.append({"version": r["tag_name"].lstrip("vV"), "date": (r.get("published_at") or "")[:10],
                    "title": r.get("name") or "", "prerelease": bool(r.get("prerelease")), "assets": names})
    out.sort(key=lambda r: key(r["version"]), reverse=True)
    return out
def verified(assets, name, limit):
    data = get(assets[name], limit, 120)
    expected = get(assets[name + ".sha256"], 4096, 30).split()[0].decode().lower()
    if not hmac.compare_digest(hashlib.sha256(data).hexdigest(), expected):
        raise ValueError("Checksum mismatch for " + name)
    return data
def install(rel):
    with open(os.path.join(folder, ".afterburn-lock"), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        ok, was, _ = current()
        html = verified(rel["assets"], GAME_ASSET, 128 << 20)
        ok, version, _ = info(html)
        if not ok or version != rel["version"]:
            raise ValueError("Release %s does not contain a matching game file" % rel["version"])
        if was != version:
            write(os.path.splitext(game)[0] + ".previous.html", open(game, "rb").read())
            write(game, html)
        # Only ever move the launcher forward. It keeps this install's file names.
        assets = rel["assets"]
        if launcher and LAUNCH_ASSET in assets and LAUNCH_ASSET + ".sha256" in assets and key(rel["version"]) > key(launcher_version):
            script = verified(assets, LAUNCH_ASSET, 1 << 20)
            if script.startswith(b"#!/usr/bin/env bash") and b"afterburn-rebuild-game" in script:
                name = os.path.basename(game)
                if name != GAME_ASSET:
                    script = script.replace(GAME_ASSET.encode(), name.encode())
                write(launcher, script, 0o755)
        write(os.path.join(folder, "update-status.js"), ("afterburnUpdate(%s)\n" % json.dumps({"version": version, "from": was})).encode())
        log("Installed", version, "over", was)
        return version
def auto():
    ok, version, repo = current()
    if not (ok and version and repo):
        log("No version or repository in", game, "- skipping"); return None
    if os.path.exists(OFF) or os.path.exists(PIN):
        log("Automatic updates paused", read(PIN) and "(pinned to %s)" % read(PIN) or ""); return None
    rel = json.loads(get(API + "/repos/%s/releases/latest" % repo, 4 << 20, 12))
    latest = rel["tag_name"].lstrip("vV")
    if key(latest) <= key(version):
        log("Up to date at", version); return None
    match = [r for r in releases(repo) if r["version"] == latest]
    if not match:
        log("Release", latest, "has no game file - skipping"); return None
    return install(match[0])
def helper(parent):
    token = secrets.token_urlsafe(18)
    status_js = os.path.join(folder, "launcher.js")
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def reply(self, code, body):
            data = json.dumps(body).encode()
            self.send_response(code)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.end_headers(); self.wfile.write(data)
        def handle_any(self):
            url = urllib.parse.urlparse(self.path)
            q = dict(urllib.parse.parse_qsl(url.query))
            if not hmac.compare_digest(q.get("token", ""), token):
                return self.reply(403, {"error": "bad token"})
            try:
                ok, version, repo = current()
                if url.path == "/status":
                    return self.reply(200, {"version": version, "launcher": launcher_version, "pinned": read(PIN) or None, "auto": not os.path.exists(OFF)})
                if url.path == "/releases":
                    rels = releases(repo)
                    return self.reply(200, {"version": version, "pinned": read(PIN) or None, "releases": [{k: r[k] for k in ("version", "date", "title", "prerelease")} for r in rels]})
                if self.command == "POST" and url.path == "/install":
                    rels = releases(repo)
                    match = [r for r in rels if r["version"] == q.get("version")]
                    if not match:
                        return self.reply(404, {"error": "No release " + q.get("version", "")})
                    installed = install(match[0])
                    newest = max((r for r in rels if not r["prerelease"]), key=lambda r: key(r["version"]), default=None)
                    if newest and newest["version"] == installed:
                        if os.path.exists(PIN): os.unlink(PIN)
                    else:
                        write(PIN, (installed + "\n").encode())
                    return self.reply(200, {"installed": installed, "pinned": read(PIN) or None})
                if self.command == "POST" and url.path == "/resume":
                    for path in (PIN, OFF):
                        if os.path.exists(path): os.unlink(path)
                    return self.reply(200, {"installed": auto(), "pinned": None})
                return self.reply(404, {"error": "unknown request"})
            except Exception as exc:
                log("Helper error:", repr(exc))
                return self.reply(500, {"error": str(exc)})
        do_GET = do_POST = handle_any
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    write(status_js, ("afterburnLauncher(%s)\n" % json.dumps({"port": server.server_address[1], "token": token, "launcher": launcher_version})).encode())
    def watch():
        while True:
            time.sleep(2)
            try: os.kill(parent, 0)
            except OSError:
                try: os.unlink(status_js)
                except OSError: pass
                os._exit(0)
    threading.Thread(target=watch, daemon=True).start()
    log("Helper listening on port", server.server_address[1])
    server.serve_forever()
try:
    if cmd == "auto": auto()
    elif cmd == "helper": helper(int(args[0]))
    elif cmd == "install":
        ok, version, repo = current()
        match = [r for r in releases(repo) if r["version"] == args[0].lstrip("vV")]
        if not match: raise SystemExit("No release " + args[0])
        install(match[0]); write(PIN, (match[0]["version"] + "\n").encode())
except Exception as exc:
    log("Update failed:", repr(exc)); sys.exit(1)
AFTERBURN_TOOL
}
launcher="$game_dir/$(basename -- "$0")"
log_dir="${XDG_DATA_HOME:-$HOME/.local/share}/Afterburn"
case "${1:-}" in
  --update) tool auto; exit ;;
  --install) tool install "${2:?Give a version, for example --install 39.0.0}"; exit ;;
esac
if command -v python3 >/dev/null; then
  mkdir -p "$log_dir"
  [[ -e "$game_dir/.no-auto-update" ]] || ( tool auto >>"$log_dir/update.log" 2>&1 & )
  # $$ becomes the browser below, so the helper stops when the game closes.
  ( tool helper "$$" >>"$log_dir/update.log" 2>&1 & )
fi
# #deck tells the game it runs from this launcher. The fragment does not
# change the page's origin, so saves stay where they are.
uri="$(file_uri "$game_file")#deck"
# Kiosk: fullscreen with no browser frame, no exit-fullscreen bubble and no
# swipe or pinch gestures. Sound starts without a click.
opts=(--no-first-run --no-default-browser-check --kiosk "--app=$uri"
  --autoplay-policy=no-user-gesture-required --overscroll-history-navigation=0
  --disable-pinch --noerrdialogs --disable-session-crashed-bubble --hide-crash-restore-bubble
  --password-store=basic --disable-features=Translate,TranslateUI,MediaRouter,GlobalMediaControls)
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
