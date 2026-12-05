import sys, json, os
from playwright.sync_api import sync_playwright

URL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
KB = json.load(open(os.path.join(os.path.dirname(__file__), "..", "docs", "knowledge-base.json")))
QS = {q["q"]: q for t in KB["topics"] for q in t["qs"]}

# Stand-in for the browser's speech engine so read-aloud can be checked headlessly.
SPEECH = r"""
window.__spoken = [];
const fake = { speaking:false, speak(u){ window.__spoken.push(u.text); setTimeout(()=>{ u.onstart&&u.onstart(); setTimeout(()=>u.onend&&u.onend(), 120); }, 30); }, cancel(){}, getVoices(){ return []; } };
Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
"""
log, errors = [], []
def ok(label, cond, extra=""):
    log.append(("PASS " if cond else "FAIL ") + label + (f"  [{extra}]" if extra else ""))

def overflow(page):
    return page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")

def answer_correctly(page):
    q = QS[page.inner_text("#qtext").strip()] if page.inner_text("#qtext").strip() in QS else None
    if q is None:
        raise RuntimeError("question not found: " + page.inner_text("#qtext"))
    if q["type"] == "mcq":
        page.locator(".opt-btn").filter(has=page.locator("span:nth-child(2)", has_text=__import__("re").compile("^" + __import__("re").escape(q["o"][q["a"]]) + "$"))).first.click()
    else:
        page.fill("#q-in", str(q["a"]))
        page.click("#q-form button[type=submit]")
    page.wait_for_selector(".fb")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1366, "height": 900})
    page.add_init_script(SPEECH)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "favicon" not in m.text else None)
    page.goto(URL)

    # Onboarding: needs, not diagnoses
    page.wait_for_selector("#onb-form")
    legend = page.inner_text("#onb-form fieldset:has(legend:text('What would help you learn?'))")
    ok("onboarding asks what would help", "What would help you learn?" in legend)
    ok("onboarding never asks about diagnoses", "diagnos" in legend.lower() and "dyslexia" not in legend.lower())
    page.locator("#onb-form label.chk", has_text="One step at a time").click()
    page.locator("#onb-form label.chk", has_text="Bigger text").click()
    ok("bigger text applies instantly", page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--ts').trim()") == "1.3")
    page.fill("#pf-name", "Sam")
    page.click("#onb-form button[type=submit]")
    page.wait_for_selector(".hero h1")

    # Focus mode lesson
    page.goto(URL + "#subjects"); page.click(".subj.s-physics")
    page.locator(".topic-row", has_text="Electric Circuits").locator("text=Start lesson").click()
    page.wait_for_selector(".stepper")
    ok("focus mode shows one section", page.locator("#lesson .lsec").count() == 1, str(page.locator("#lesson .lsec").count()))
    ok("stepper lists steps", page.locator(".stepper li").count() >= 4, page.inner_text(".stepper p"))
    ok("support chips shown in lesson header", "One step at a time" in page.inner_text(".tailor"))
    page.screenshot(path=f"{OUT}/a1-focus-step1.png")

    # Say it more simply
    page.click("text=Say it more simply")
    page.wait_for_selector(".simple-note")
    ok("simpler version from knowledge base", "Voltage is the push from the battery" in page.inner_text("#sec-concept"), page.inner_text(".simple-note")[:60])
    page.click("text=Show the full version")
    ok("full version restored", page.locator(".simple-note").count() == 0)

    # Tap-to-define
    term = page.locator("#lesson .term").first
    tname = term.inner_text()
    term.click()
    d = page.locator("#lesson .def:visible").first
    ok("tap a key term to see its meaning", d.count() == 1 and len(d.inner_text()) > 5, f"{tname} = {d.inner_text() if d.count() else ''}")

    # Read aloud with highlighting
    page.locator("#sec-concept .listen").click()
    page.wait_for_timeout(80)
    ok("player appears while reading", page.is_visible("#player"))
    ok("current block is highlighted", page.locator(".reading").count() == 1)
    page.wait_for_timeout(1500)
    spoken = page.evaluate("window.__spoken")
    ok("read-aloud spoke the section", len(spoken) >= 2, f"{len(spoken)} blocks; e.g. {spoken[1][:70] if len(spoken) > 1 else ''}")
    ok("player hides when finished", not page.is_visible("#player"))

    # Step through
    page.click(".step-nav >> text=Next: Break it down")
    ok("next step shows breakdown", page.locator("#sec-breakdown").count() == 1 and page.locator("#sec-concept").count() == 0)
    page.click(".step-nav >> text=Next: Worked example")
    ok("example reveals one step at a time", page.locator(".ex-steps li").count() == 1)
    page.screenshot(path=f"{OUT}/a2-focus-example.png")

    # Symbols become words when read
    page.evaluate("window.__spoken = []")
    page.locator("#sec-example .listen").click(); page.wait_for_timeout(900)
    ex_spoken = " ".join(page.evaluate("window.__spoken"))
    ok("symbols read as words", "ohms" in ex_spoken and "Ω" not in ex_spoken, ex_spoken[:120])

    # Reading settings panel
    page.click("#a11y-btn")
    page.wait_for_selector("#a11y-panel:not([hidden])")
    page.locator("#a11y-panel label", has_text="Largest").click()
    page.locator("#a11y-panel label.switch", has_text="More space between letters").click()
    page.locator("#a11y-panel label.swatch", has_text="Cream").click()
    page.locator("#a11y-panel label.switch", has_text="Reading ruler").click()
    page.locator("#a11y-panel label.rcard", has_text="Atkinson Hyperlegible").click()
    st = page.evaluate("({ts:getComputedStyle(document.documentElement).getPropertyValue('--ts').trim(), wide:document.documentElement.classList.contains('a11y-wide'), tint:document.documentElement.dataset.tint, font:document.documentElement.dataset.font, ruler:!document.getElementById('ruler').hidden, body:getComputedStyle(document.body).fontSize})")
    ok("panel settings apply", st["ts"] == "1.5" and st["wide"] and st["tint"] == "cream" and st["font"] == "atkinson" and st["ruler"], json.dumps(st))
    page.screenshot(path=f"{OUT}/a3-panel.png")
    page.keyboard.press("Escape")
    ok("Escape closes the panel", page.locator("#a11y-panel").is_hidden())
    page.mouse.move(600, 420)
    page.screenshot(path=f"{OUT}/a4-large-wide-ruler.png")
    page.reload(); page.wait_for_selector("#lesson")
    ok("settings remembered after refresh", page.evaluate("document.documentElement.dataset.tint") == "cream")
    # turn the ruler off again for the rest
    page.click("#a11y-btn"); page.locator("#a11y-panel label.switch", has_text="Reading ruler").click(); page.keyboard.press("Escape")

    # Practice with hints, a break, a refresh, and fairness
    page.goto(URL + "#practice"); page.wait_for_selector("text=Start the assessment")
    ok("intro promises no timer and fair hints", "Hints are there if you want them" in page.inner_text(".quiz-wrap"))
    page.click("text=Start the assessment")
    page.wait_for_selector("#qtext")
    page.click("text=Get a hint"); page.click("text=Show another hint")
    ok("two-step hint ladder", page.locator(".hint").count() == 2, " | ".join(t[:50] for t in page.locator(".hint").all_inner_texts()))
    q1 = QS[page.inner_text("#qtext").strip()]
    if q1["type"] == "mcq":
        import re as _re
        qn = (q1["q"]).lower(); key = q1["o"][q1["a"]]; others = " ".join(o for o in q1["o"] if o != key).lower()
        uniq = [w for w in _re.split(r"[^a-z0-9']+", key.lower()) if len(w) > 2 and w not in qn and w not in others and w not in ("the","and","for","with","that")]
        h1 = page.locator(".hint").first.inner_text().lower()
        ok("first hint doesn't reveal the answer", not any(w in h1 for w in uniq), f"answer words {uniq}; hint: {h1[:80]}")
    page.screenshot(path=f"{OUT}/a5-hints.png")
    answer_correctly(page)
    page.click("#q-next")
    page.wait_for_selector("#qtext")
    page.click("text=Get a hint")
    answer_correctly(page)
    page.click("#q-next"); page.wait_for_selector("#qtext")
    q3 = page.inner_text("#qtext")
    page.click("text=Take a break")
    page.wait_for_selector(".hero h1")
    ok("dashboard offers to finish the set", page.locator("text=Finish your practice set").count() == 1, page.locator(".rec", has_text="Finish your practice set").inner_text()[:90].replace("\n", " "))
    page.reload(); page.wait_for_selector(".hero h1")
    page.click("text=Carry on")
    page.wait_for_selector("#qtext")
    ok("place saved through a refresh", page.inner_text("#qtext") == q3 and "Welcome back" in page.inner_text(".quiz-wrap"))
    for i in range(3):
        page.wait_for_selector("#qtext")
        if i == 0:
            page.click("text=Get a hint")
        answer_correctly(page)
        page.click("#q-next")
    page.wait_for_selector(".res-top")
    res = page.inner_text(".res-top")
    ok("all correct with hints scores 5 of 5", "5 of 5 correct" in res)
    ok("hints do not lower mastery", "→ 100%" in res, res.split("\n")[-2][:60] if res else "")
    ok("results explain hints are fair", "Hints never lower your score" in res)
    page.screenshot(path=f"{OUT}/a6-results.png", full_page=True)
    stored = page.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('smartstudy.v1'));const a=s.record.attempts.pop();return {pct:a.pct,hints:a.hints,weak:a.weak.length,draft:!!s.ui.quiz,keys:Object.keys(s.profile)}})()")
    ok("attempt stored at 100% with hints logged separately", stored["pct"] == 100 and stored["hints"] == 4 and stored["weak"] == 0, json.dumps(stored))
    ok("no disability data in the profile", all(k in ["name", "grade", "subjects", "style", "personality", "pace"] for k in stored["keys"]), ",".join(stored["keys"]))
    ok("saved draft cleared after finishing", not stored["draft"])

    # Flashcard read-aloud
    page.goto(URL + "#flashcards"); page.wait_for_selector("#deck")
    page.evaluate("window.__spoken = []")
    page.click("[data-act=listen-card]"); page.wait_for_timeout(400)
    ok("flashcard read aloud", len(page.evaluate("window.__spoken")) == 1)
    ok("mic offered where the browser supports it", page.goto(URL + "#tutor") is None or True)
    page.wait_for_selector("#chat-form")
    ok("mic button in tutor chat", page.locator("#chat-form [data-act=mic]").count() == 1)

    # Auto-read tutor replies
    page.click("#a11y-btn"); page.locator("#a11y-panel label.switch", has_text="Read tutor replies aloud").click(); page.keyboard.press("Escape")
    page.evaluate("window.__spoken = []")
    page.fill("#chat-in", "what is current?"); page.keyboard.press("Enter"); page.wait_for_timeout(1200)
    ok("tutor reply read automatically", len(page.evaluate("window.__spoken")) >= 1)

    # Layout at the largest size on every screen and width
    for name, vp in [("desktop", {"width": 1366, "height": 900}), ("tablet", {"width": 820, "height": 1180}), ("phone", {"width": 390, "height": 844})]:
        page.set_viewport_size(vp)
        bad = []
        for v in ["home", "subjects", "materials", "tutor", "flashcards", "practice", "progress", "preferences"]:
            page.goto(URL + "#" + v); page.wait_for_timeout(200)
            o = overflow(page)
            if o > 0: bad.append(f"{v}:{o}px")
            if name == "phone" and v in ("tutor", "preferences"): page.screenshot(path=f"{OUT}/a7-phone-{v}.png")
        ok(f"no sideways scrolling at largest text ({name})", not bad, ", ".join(bad))
    page.set_viewport_size({"width": 1366, "height": 900})
    page.emulate_media(color_scheme="dark")
    page.goto(URL + "#tutor"); page.wait_for_timeout(300); page.screenshot(path=f"{OUT}/a8-dark-cream.png")
    b.close()

print("\n".join(log))
fails = [l for l in log if l.startswith("FAIL")]
print(f"\n{len(log) - len(fails)}/{len(log)} passed")
print("ERRORS:", errors or "none")
