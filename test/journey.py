import sys, os, json
from playwright.sync_api import sync_playwright

URL = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)
errors = []
log = []

def shot(page, name):
    page.screenshot(path=f"{OUT}/{name}.png", full_page=False)

def overflow(page):
    return page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1366, "height": 900})
    page = ctx.new_page()
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type in ("error",) else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.goto(URL)
    page.wait_for_selector("text=Explore as Maya")
    shot(page, "01-onboarding")

    page.click("text=Explore as Maya")
    page.wait_for_selector(".hero h1")
    log.append("dashboard h1: " + page.inner_text(".hero h1"))
    log.append("hero lede: " + page.inner_text(".hero .lede"))
    shot(page, "02-dashboard")
    page.screenshot(path=f"{OUT}/02b-dashboard-full.png", full_page=True)

    # Subject + topic selection
    page.click("nav#nav >> text=Learn")
    page.click(".subj.s-physics")
    page.wait_for_selector("#topic-panel")
    log.append("grade selected: " + page.inner_text(".seg [aria-checked=true]"))
    log.append("topics: " + " | ".join(page.locator(".topic-row h3").all_inner_texts()))
    shot(page, "03-subjects")
    page.locator(".topic-row", has_text="Electric Circuits").locator("text=Start lesson").click()
    page.wait_for_selector("#lesson")
    log.append("lesson title: " + page.inner_text(".lesson-head h1"))
    log.append("memory: " + page.inner_text(".memory"))
    shot(page, "04-tutor")
    page.screenshot(path=f"{OUT}/04b-tutor-full.png", full_page=True)

    # Worked example step reveal
    n0 = page.locator(".ex-steps li").count()
    if page.locator("text=Show next step").count():
        page.click("text=Show next step")
    log.append(f"example steps {n0} -> {page.locator('.ex-steps li').count()}")

    # Understanding check: pick a wrong answer
    wrong = page.locator(".opt-btn", has_text="Less than 0.5 A")
    wrong.click()
    page.wait_for_selector("#check-fb .fb")
    log.append("check fb: " + page.inner_text("#check-fb .fb")[:160])

    # Chat: confused + concept question + example
    for q in ["I don't get the difference between voltage and current", "what is resistance?", "Can you give me another example?"]:
        page.fill("#chat-in", q)
        page.keyboard.press("Enter")
        page.wait_for_timeout(900)
    msgs = page.locator(".msg.tutor .bubble").all_inner_texts()
    log.append(f"chat tutor msgs: {len(msgs)}")
    for m in msgs[-3:]:
        log.append("  > " + m[:200].replace("\n", " / "))
    log.append("chat src labels: " + " | ".join(page.locator(".msg .src").all_inner_texts()[-3:]))
    page.locator("#chat").screenshot(path=f"{OUT}/05-chat.png")

    # Flashcards
    page.click(".lesson-head >> text=Flashcards")
    page.wait_for_selector("#deck")
    shot(page, "06-flashcards")
    page.click(".flash[data-i='0']")
    page.wait_for_timeout(700)
    shot(page, "06b-flash-flipped")
    n = page.locator(".flash").count()
    for i in range(n):
        page.click("[data-act=mark][data-m=%s]" % ("known" if i % 3 else "learning"))
        page.wait_for_timeout(450)
    page.wait_for_selector(".deck-sum")
    log.append("deck summary: " + page.inner_text(".deck-sum h2"))
    page.locator(".deck-sum").screenshot(path=f"{OUT}/07-deck-summary.png")

    # Practice assessment — answer everything wrong except mcq #1
    page.click(".deck-sum >> text=Start practice assessment")
    page.wait_for_selector("text=Start the assessment")
    shot(page, "08-quiz-intro")
    page.click("text=Start the assessment")
    for i in range(5):
        page.wait_for_selector("#qtext")
        tags = page.locator(".quiz-wrap .tags .tag").all_inner_texts()
        qtxt = page.inner_text("#qtext")
        if page.locator(".opt-btn").count():
            # choose a wrong option
            opts = page.locator(".opt-btn")
            idx = 0
            for k in range(opts.count()):
                if k == 1:
                    idx = k
            opts.nth(1 if i else 0).click()
        else:
            is_num = page.evaluate("document.getElementById('q-in').tagName") == "INPUT"
            page.fill("#q-in", "7" if is_num else "it is the flow")
            page.click("#q-form button[type=submit]")
        page.wait_for_selector(".fb")
        verdict = page.inner_text(".fb .verdict")
        log.append(f"Q{i+1} [{', '.join(tags)}] {qtxt[:70]} -> {verdict}")
        if i == 1:
            shot(page, "09-quiz-feedback")
        page.click("#q-next")
    page.wait_for_selector(".res-top")
    log.append("results: " + page.inner_text(".res-top h1") + " | " + page.inner_text(".delta"))
    log.append("struggled: " + page.inner_text(".res-block:has(h2:text('Where you struggled'))")[:200].replace("\n", " "))
    log.append("next: " + page.inner_text(".next-card")[:200].replace("\n", " "))
    page.screenshot(path=f"{OUT}/10-results.png", full_page=True)

    # Progress
    page.click("nav#nav >> text=My progress")
    page.wait_for_selector(".prog-hero")
    log.append("weak list: " + " | ".join(page.locator("article:has(h2:text('Needs another look')) .mist .top b").all_inner_texts()))
    page.screenshot(path=f"{OUT}/11-progress.png", full_page=True)

    # Back to tutor: memory + focus tags
    page.click(".side-topic >> text=Lesson and tutor")
    page.wait_for_selector(".memory")
    log.append("memory after: " + page.inner_text(".memory")[:240].replace("\n", " "))
    log.append("focus parts: " + " | ".join(page.locator(".part.focus h3").all_inner_texts()))
    log.append("recall: " + (page.locator(".part .recall").first.inner_text()[:200] if page.locator(".part .recall").count() else "none"))

    # Persistence across reload
    page.reload()
    page.wait_for_selector(".lesson-head h1")
    log.append("after reload view: " + page.inner_text(".lesson-head h1") + " | attempts: " + str(page.evaluate("JSON.parse(localStorage.getItem('smartstudy.v1')).record.attempts.length")))

    # Materials
    page.click("nav#nav >> text=My Materials"); page.click("text=Add notes or a book")
    page.wait_for_selector("#mat-form")
    page.fill("#mat-title", "Unit 3 circuits notes")
    page.select_option("#mat-subject", "physics")
    page.fill("#mat-text", "Circuits unit notes from Ms. Patel.\n\nVoltage: the electric potential difference between two points, measured with a voltmeter connected in parallel.\n\nCurrent is the rate of flow of electric charge. In our lab we measured current with an ammeter placed in series with the bulb, and the current was the same on both sides of the bulb.\n\nKirchhoff's voltage law says the voltages around any closed loop add to zero, so in a series circuit the voltage drops add up to the battery voltage.")
    page.click("#mat-form button[type=submit]")
    page.wait_for_selector(".mat-page")
    page.click("nav#nav >> text=My Materials")
    log.append("materials: " + " | ".join(page.locator(".mat-list b").all_inner_texts()))
    page.click("nav#nav >> text=Preferences"); page.wait_for_selector("#prefs-form")
    # Change preference: visual + direct + fast
    page.check("input[name=style][value=visual]")
    page.check("input[name=personality][value=direct]")
    page.check("input[name=pace][value=fast]")
    page.click("#prefs-form button[type=submit]")
    page.wait_for_timeout(300)
    page.goto(URL.split('#')[0] + "#tutor")
    page.wait_for_selector("#lesson")
    log.append("tailor chips: " + page.inner_text(".tailor"))
    log.append("has concept map: " + str(page.locator(".cmap").count()) + ", from notes: " + str(page.locator(".lsec.mat blockquote").count()))
    page.fill("#chat-in", "how do I measure voltage")
    page.keyboard.press("Enter")
    page.wait_for_timeout(900)
    log.append("material chat: " + page.locator(".msg.tutor .bubble").last.inner_text()[:200].replace("\n", " / ") + " || " + page.locator(".msg .src").last.inner_text())
    page.screenshot(path=f"{OUT}/12-tutor-visual-full.png", full_page=True)
    page.goto(URL.split('#')[0] + "#flashcards")
    page.wait_for_selector("#deck")
    log.append("deck sources: " + " | ".join(page.locator(".page-head .tags .tag").all_inner_texts()) + " first card: " + page.locator(".flash .fq").first.inner_text())
    log.append("overflow desktop: %s" % overflow(page))

    # Tablet + phone + dark
    for name, vp in [("tablet", {"width": 820, "height": 1180}), ("phone", {"width": 390, "height": 844})]:
        page.set_viewport_size(vp)
        for v in ["home", "subjects", "materials", "tutor", "flashcards", "practice", "progress", "preferences"]:
            page.goto(URL.split('#')[0] + "#" + v)
            page.wait_for_timeout(250)
            o = overflow(page)
            if o > 0:
                log.append(f"OVERFLOW {name} {v}: {o}px")
            if v in ("home", "tutor", "flashcards"):
                shot(page, f"13-{name}-{v}")
    page.set_viewport_size({"width": 1366, "height": 900})
    page.emulate_media(color_scheme="dark")
    page.goto(URL.split('#')[0] + "#home"); page.wait_for_timeout(300); shot(page, "14-dark-home")
    page.goto(URL.split('#')[0] + "#tutor"); page.wait_for_timeout(300); shot(page, "14-dark-tutor")
    b.close()

print("\n".join(log))
print("\nERRORS:" if errors else "\nNo console errors.")
print("\n".join(errors))
