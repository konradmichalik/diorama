#!/usr/bin/env python3
"""Klickt das gebaute Spiel in einem Browser ohne Bildschirm durch und meldet Seitenfehler.

Braucht Python-Playwright mit Chromium (pip install playwright; playwright install chromium) und `npm install`.
Aufruf: python3 tests/smoke.py [breite hoehe]
"""
import pathlib, subprocess, sys, tempfile

root = pathlib.Path(__file__).resolve().parent.parent
size = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (393, 852)
page_file = pathlib.Path(tempfile.mkdtemp(prefix="diorama-")) / "index.html"
subprocess.run(["node", str(root / "tools/build.mjs"), "--single", str(page_file), "--hook", str(root / "tests/hooks/browser.js")], check=True, stdout=subprocess.DEVNULL)
LOCAL = {
    "three.min.js": root / "node_modules/three/build/three.min.js",
    "OrbitControls.js": root / "node_modules/three/examples/js/controls/OrbitControls.js",
}

from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    page = browser.new_context(viewport={"width": size[0], "height": size[1]}, has_touch=True, is_mobile=size[0] < 900).new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:300]))
    def serve(file):
        return lambda route: route.fulfill(path=str(file), content_type="text/javascript")

    for name, file in LOCAL.items():
        page.route("**/" + name, serve(file))
    page.route("**/fonts.googleapis.com/**", lambda route: route.abort())

    click = lambda i: page.evaluate("i => document.getElementById(i).click()", i)
    hidden = lambda i: page.evaluate("i => document.getElementById(i).hidden", i)
    state = lambda: page.evaluate("() => window.__st()")
    steps = []

    def step(name, ok):
        steps.append((name, bool(ok)))
        print(("ok   " if ok else "FAIL ") + name, flush=True)

    def close_finds():
        for _ in range(12):
            if hidden("find"):
                break
            click("findNext")
            page.wait_for_timeout(300)

    page.goto(page_file.as_uri())
    page.wait_for_timeout(9000)
    step("Start zeigt die Karte mit Weiterreisen", not hidden("intro") and hidden("loader"))
    step("Willkommen zeigt drei Blätter und beginnt mit Weiter", page.evaluate("() => document.querySelectorAll('#wcTrack .wcSlide').length === 3 && document.getElementById('introFree').textContent === 'Weiter'"))
    for _ in range(2):
        click("introFree")
        page.wait_for_timeout(700)
    step("Letztes Blatt bietet Reise beginnen an", page.evaluate("() => document.getElementById('introFree').textContent === 'Reise beginnen'"))
    click("introFree")
    page.wait_for_timeout(2500)
    step("Ankunft beginnt mit Schritt 1", state()["tut"] == 1 and not hidden("coach"))
    for _ in range(3):
        page.evaluate("() => window.__auto(1)")
        page.wait_for_timeout(500)
    step("Ankunft steht nach drei Zügen beim letzten Schritt", state()["tut"] == 4)
    page.evaluate("() => window.__auto(1)")
    page.wait_for_timeout(500)
    step("Ankunft endet nach vier Schritten", state()["tut"] == 0)
    page.evaluate("() => window.__auto(300)")
    page.wait_for_timeout(4000)
    close_finds()
    step("Ergebnis bietet Weiterreisen an", state()["over"] and page.evaluate("() => document.getElementById('again').textContent") == "Weiterreisen")
    click("again")
    page.wait_for_timeout(2500)
    s = state()
    step("Erste Etappe der Waldinsel läuft", s["mode"] == "camp" and s["camp"] == {"type": "wald", "i": 0})
    page.evaluate("() => window.__auto(300)")
    page.wait_for_timeout(4000)
    close_finds()
    step("Etappe endet", state()["over"])
    click("otherMode")
    page.wait_for_timeout(6500)
    labels = page.evaluate("() => [...document.querySelectorAll('.rtStop')].map(b => b.textContent)")
    step("Reiseroute zeigt Ankunft und Waldinsel", not hidden("journal") and len(labels) >= 2)
    page.evaluate("() => [...document.querySelectorAll('.rtStop')].find(b => b.textContent.includes('Wald')).click()")
    page.wait_for_timeout(900)
    step("Inselseite zeigt drei Etappen und Entdeckungen", page.evaluate("() => document.querySelectorAll('.jrStage').length === 3 && document.querySelectorAll('.jrFind').length > 0"))
    click("jrBack")
    click("jrClose")
    dialogs = [("openSettings", "settings", "settingsClose"), ("openShare", "shareBox", "shareClose"), ("menuModes", "modesBox", "mbClose"), ("openMiles", "milesBox", "milesClose")]
    for opener, box, closer in dialogs:
        click("menuBtn")
        click(opener)
        page.wait_for_timeout(700)
        # ohne freigeschaltete Spielarten führt der Menüpunkt direkt auf die freie Insel
        step(f"Dialog {box} öffnet", not hidden(box) or (box == "modesBox" and state()["mode"] == "free"))
        click(closer)
    step("Meilensteine zählen gelegte Kacheln", page.evaluate("() => (JSON.parse(localStorage.getItem('diorama-stats')).ms || {}).tiles > 0"))
    step("Einstellungen bieten Sichern und Große Schrift", page.evaluate("() => !!document.getElementById('saveOut') && !!document.getElementById('setBig')"))
    click("menuBtn")
    click("openPhoto")
    page.wait_for_timeout(900)
    click("photoTake")
    page.wait_for_timeout(2500)
    step("Postkarte entsteht", page.evaluate("() => !document.getElementById('card').hidden"))
    click("cardClose")
    click("photoBack")
    # Ketten, Geschenke und große Gebiete auf einer freien Insel: Wasser und Wald ans Dorf, dann weitere Wälder
    isle = lambda: page.evaluate("() => window.__isle()")
    names = lambda: [n[3] for n in page.evaluate("() => window.__names()")]
    put = lambda kind, q, r: (page.evaluate("a => window.__put(a[0], a[1], a[2])", [kind, q, r]), page.wait_for_timeout(700))
    page.evaluate("() => window.__mode('free')")
    page.wait_for_timeout(2500)
    put("wasser", -1, 0)
    put("wald", -2, 1)
    before = isle()
    put("wald", -1, 1)
    step("Wald neben Dorf und Wasser wird Sägewerk und schenkt eine Kachel", "Sägewerk" in names() and isle()["gifted"] == before["gifted"] + 1 and isle()["remaining"] >= before["remaining"])
    step("Der Wald daneben zieht im selben Zug als Holzfällerlager nach", "Holzfällerlager" in names())
    page.evaluate("() => window.__undo()")
    page.wait_for_timeout(700)
    step("Zurücknehmen stellt Kette und Geschenk zurück", "Sägewerk" not in names() and isle()["gifted"] == before["gifted"])
    for q, r in [(-1, 1), (-2, 2), (-3, 2), (-3, 3)]:
        put("wald", q, r)
    step("Fünf Wälder am Stück gelten als großes Gebiet", isle()["big"] >= 5)
    for btn, box, closer in [("scoreBtn", "scoreBox", "scoreClose"), ("bagBtn", "bagBox", "bagClose")]:
        click(btn)
        page.wait_for_timeout(500)
        step(f"Übersicht {box} öffnet", not hidden(box))
        click(closer)
    heights = page.evaluate("() => Object.values(window.__trayH()).map(v => v[0])")
    step("Die Ablage ist bei jeder Kachelart gleich hoch", len(set(heights)) == 1)
    page.evaluate("() => window.__open('journal')")
    page.wait_for_timeout(600)
    scroll = page.evaluate("() => { const e = document.querySelector('.settings.journal .jrScroll'); e.scrollTop = 300; return [getComputedStyle(e).overflowY, e.scrollHeight > e.clientHeight, e.scrollTop > 0]; }")
    step("Die Reisekarte lässt sich scrollen", scroll[0] == "auto" and (not scroll[1] or scroll[2]))
    page.evaluate("() => document.querySelector('#journal .xClose').click()")
    step("Das Schließen-Zeichen schließt die Reisekarte", hidden("journal"))
    click("menuBtn")
    click("openSettings")
    click("q-ultra")
    page.wait_for_timeout(2500)
    step("Stufe Ultra lässt sich wählen", isle()["level"] == 4)
    click("q-auto")
    click("settingsClose")
    step("keine Seitenfehler", not errors)
    for e in errors[:8]:
        print("     " + e)
    browser.close()
    sys.exit(0 if all(ok for _, ok in steps) else 1)
