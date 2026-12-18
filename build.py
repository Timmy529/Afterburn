"""Build web, portable HTML and Steam Deck packages with Python 3.9+."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import zipfile

ROOT = Path(__file__).resolve().parent
SRC, ASSETS, ART, DECK = (ROOT / x for x in ("src", "assets", "art", "deck"))
OUT = ROOT / "build"
WEB = OUT / "web"

def inline_script(match):
    path = WEB / match[1].decode("ascii")
    data = path.read_bytes()
    if path.name == "music.js":
        def track(m):
            audio = (WEB / m[0].decode("ascii")).read_bytes()
            return b"data:audio/mpeg;base64," + base64.b64encode(audio)
        data = re.sub(rb"audio/[\w.-]+\.mp3", track, data)
    if b"</script" in data.lower():
        raise ValueError(f"Escape closing script tags in {path.name} before embedding")
    return b"<script>" + data + b"\n</script>"

def package(html, version):
    payload = io.BytesIO()
    with zipfile.ZipFile(payload, "w") as archive:
        for name, (date, attr, method, system) in json.loads((DECK/"archive.json").read_text()).items():
            entry = zipfile.ZipInfo(name, tuple(date))
            entry.external_attr, entry.compress_type, entry.create_system = attr, method, system
            path = (ART if name.endswith(".png") else DECK) / name
            data = html if name == "Afterburn.html" else path.read_bytes()
            if name.endswith(".sh"):
                data = data.replace(b"@AFTERBURN_VERSION@", version.encode())
            archive.writestr(entry, data)
    raw = payload.getvalue()
    body = (DECK / "installer.sh.in").read_bytes()
    assert body.count(b"@PAYLOAD_SHA256@") == 1
    installer = OUT / "Install-Afterburn.sh"
    with installer.open("wb") as out:
        out.write(body.replace(b"@PAYLOAD_SHA256@", hashlib.sha256(raw).hexdigest().encode()))
        out.write(b"\n: <<'AFTERBURN_DATA'\n")
        base64.encode(io.BytesIO(raw), out)
        out.write(b"AFTERBURN_DATA\n")
    installer.chmod(0o755)

def main():
    WEB.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ASSETS / "audio", WEB / "audio", dirs_exist_ok=True)
    for script in SRC.glob("*.js"):
        shutil.copyfile(script, WEB / script.name)
    # Preserve v38's classic script scope and initialization order.
    game = SRC / "game"
    order = json.loads((game / "order.json").read_text())
    if sorted(order) != sorted(p.name for p in game.glob("*.js")):
        raise ValueError("List each game script exactly once in src/game/order.json")
    (WEB / "game.js").write_bytes(b"".join((game / name).read_bytes() for name in order))

    page = (SRC / "index.html").read_bytes()
    # The launcher's updater reads these to find newer GitHub releases.
    meta = json.loads((ROOT / "package.json").read_text())
    version = os.environ.get("AFTERBURN_VERSION") or meta["version"]
    repo = os.environ.get("AFTERBURN_REPO") or meta.get("repository", "")
    if not re.fullmatch(r"\d+(\.\d+)*", version) or not re.fullmatch(r"([\w.-]+/[\w.-]+)?", repo):
        raise ValueError("Check the version and repository in package.json")
    page = page.replace(b"{{version}}", version.encode()).replace(b"{{repo}}", repo.encode())
    page = page.replace(b"{{licenses}}", (ASSETS / "fonts/LICENSE.txt").read_bytes())
    for name in ("main", "crt"):
        css = (SRC / "styles" / (name + ".css")).read_bytes()
        for asset in [ART / "Cover.png", *sorted((ASSETS / "fonts").glob("*.ttf"))]:
            url = ("../../" + asset.relative_to(ROOT).as_posix()).encode()
            mime = b"image/png" if asset.suffix == ".png" else b"font/ttf"
            css = css.replace(url, b"data:" + mime + b";base64," + base64.b64encode(asset.read_bytes()))
        page = page.replace(("{{" + name + "}}").encode(), b"<style>" + css + b"</style>")
    (WEB/"index.html").write_bytes(page)
    html = re.sub(rb'<script src="([\w.-]+\.js)"></script>', inline_script,
                  page.replace(b"window.OFFLINE_EDITION=false", b"window.OFFLINE_EDITION=true"))
    (OUT/"Afterburn.html").write_bytes(html)
    size = (len(html)+4)//5
    for i in range(5):
        (WEB/f"cartridge-{i}.bin").write_bytes(html[i*size:(i+1)*size])
    package(html, version)
    # The release also carries the launcher, so installed launchers can update themselves.
    launcher = OUT / "Launch-Afterburn.sh"
    launcher.write_bytes((DECK / "Launch-Afterburn.sh").read_bytes().replace(b"@AFTERBURN_VERSION@", version.encode()))
    launcher.chmod(0o755)
    with zipfile.ZipFile(OUT / "Afterburn-Art.zip", "w") as archive:
        for p in sorted(ART.glob("*.png")):
            archive.write(p, p.name)
    for item in ("Afterburn.html", "Install-Afterburn.sh"):
        print(hashlib.sha256((OUT/item).read_bytes()).hexdigest(), item)

if __name__ == "__main__":
    main()
