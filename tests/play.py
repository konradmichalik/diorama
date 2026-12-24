#!/usr/bin/env python3
"""Spielt das gebaute Spiel in einem Browser ohne Bildschirm an und legt Bildschirmfotos ab.

Beispiele:
  python3 tests/play.py --stage wald 0 --auto 99 --shots 0.5,3,8      Etappe bis zum Ende, drei Fotos danach
  python3 tests/play.py --size 852 393 --mode free --auto 10          zehn Züge auf der freien Insel, ein Foto
  python3 tests/play.py --fresh --js "document.getElementById('introFree').click()"   erster Start mit Einführung

Ohne --fresh wird tests/fixtures/stats-full.json geladen (Reise geschafft, Einführung gesehen).
Die Fotos liegen danach unter tests/.shots/. Braucht Python-Playwright mit Chromium und `npm install`.
"""
import argparse, pathlib, subprocess, tempfile

root = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser()
ap.add_argument("--size", nargs=2, type=int, default=[393, 852])
ap.add_argument("--fresh", action="store_true", help="leerer Spielstand: die Einführung startet")
ap.add_argument("--stage", nargs=2, metavar=("INSEL", "ETAPPE"), help="Etappe der Reise starten, z. B. wald 0")
ap.add_argument("--mode", help="Spielart starten: free, daily, storm, zen")
ap.add_argument("--js", help="eigener Start als JavaScript")
ap.add_argument("--auto", type=int, default=0, help="so viele Züge mit dem besten Feld spielen (endet mit der Insel)")
ap.add_argument("--shots", default="1.5", help="Sekunden nach dem letzten Zug, kommagetrennt")
ap.add_argument("--name", default="shot")
a = ap.parse_args()

page_file = pathlib.Path(tempfile.mkdtemp(prefix="diorama-")) / "index.html"
subprocess.run(["node", str(root / "tools/build.mjs"), "--single", str(page_file), "--hook", str(root / "tests/hooks/browser.js")], check=True, stdout=subprocess.DEVNULL)
LOCAL = {"three.min.js": root / "node_modules/three/build/three.min.js", "OrbitControls.js": root / "node_modules/three/examples/js/controls/OrbitControls.js"}
out = root / "tests/.shots"
out.mkdir(exist_ok=True)

from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    w, h = a.size
    page = browser.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=w < 900).new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:300]))

    def serve(file):
        return lambda route: route.fulfill(path=str(file), content_type="text/javascript")

    for name, file in LOCAL.items():
        page.route("**/" + name, serve(file))
    page.route("**/fonts.googleapis.com/**", lambda route: route.abort())
    page.goto(page_file.as_uri())
    page.wait_for_timeout(1500)
    if not a.fresh:
        page.evaluate("s => localStorage.setItem('diorama-stats', s)", (root / "tests/fixtures/stats-full.json").read_text())
        page.reload()
    page.wait_for_timeout(9000)  # Ladebild und Aufwärmen
    if a.stage:
        page.evaluate("([t, i]) => window.__stage(t, +i)", a.stage)
    elif a.mode:
        page.evaluate("m => window.__mode ? window.__mode(m) : document.getElementById('introFree').click()", a.mode)
    elif a.js:
        page.evaluate("() => {" + a.js + "}")
    page.wait_for_timeout(2500)
    for _ in range(a.auto):
        if page.evaluate("() => window.__st().over"):
            break
        page.evaluate("() => window.__auto(1)")
        page.wait_for_timeout(120)
    t = 0.0
    for k, at in enumerate(float(x) for x in a.shots.split(",")):
        page.wait_for_timeout(max(0, int((at - t) * 1000)))
        t = at
        file = out / f"{a.name}-{w}x{h}-{k}.png"
        page.screenshot(path=str(file))
        print(file)
    print("state", page.evaluate("() => window.__st()"))
    print("errors", errors)
    browser.close()
