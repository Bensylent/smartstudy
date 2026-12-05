import sys, json, re
from playwright.sync_api import sync_playwright

URL, OUT = sys.argv[1], sys.argv[2]
MOCK = r"""
window.__calls = [];
const lesson = {intro:"Let's build this up together.", concept:"Think of a circuit as a loop where a battery gives each charge energy.", breakdown:[{title:"Current",text:"Current is charge per second."},{title:"Voltage",text:"Voltage is energy per charge."},{title:"Resistance and Ohm’s law",text:"V = IR links them."}], example:{problem:"6 V across 2 Ω?", steps:["I = V/R","I = 6/2 = 3 A"], answer:"3 A"}, check:{question:"Which is energy per charge?", options:["Voltage","Current","Resistance","Power"], answer:0, why:"Volts are joules per coulomb."}, usedMaterial:false};
const cards = {cards:[1,2,3,4,5,6].map(i=>({front:"Live card "+i, back:"Back "+i, concept:"Voltage", fromMaterial:false}))};
const qs = {questions:[
 {type:"mcq",level:"intro",concept:"Current",question:"Live Q1: unit of current?",options:["ampere","volt","ohm","watt"],answer:0,why:"Amps."},
 {type:"num",level:"intro",concept:"Resistance and Ohm’s law",question:"Live Q2: 10 V, 5 Ω, current?",answer:"2",unit:"A",why:"10/5"},
 {type:"mcq",level:"core",concept:"Voltage",question:"Live Q3: voltmeter goes…",options:["in parallel","in series"],answer:0,why:"Across."},
 {type:"short",level:"core",concept:"Voltage",question:"Live Q4: what is voltage?",answer:"Energy per unit charge",keywords:[["energy"]],why:"J/C"},
 {type:"num",level:"challenge",concept:"Series and parallel",question:"Live Q5: two 4 Ω in parallel?",answer:2,unit:"Ω",why:"Half."}]};
// My Materials: replies are built from the notes inside the prompt, so every quote is real.
function wait(ms, signal) { return new Promise((res, rej) => { const t = setTimeout(res, ms); if (signal && !window.__ignoreSignal) signal.addEventListener('abort', () => { clearTimeout(t); rej({code: 'aborted', message: 'aborted'}); }); }); }
function matSections(prompt) {
  const body = prompt.slice(prompt.lastIndexOf('<material>') + 10, prompt.lastIndexOf('</material>')), out = []; let cur = null;
  for (const line of body.split('\n')) { const h = line.match(/^## (.+)/); if (h) { cur = {name: h[1].trim(), text: ''}; out.push(cur); } else if (cur) cur.text += line + '\n'; }
  return out.map(s => ({name: s.name, sents: (s.text.replace(/^#.*$/mg, '').match(/[^.!?\n]+[.!?]/g) || []).map(x => x.trim()).filter(x => x.split(' ').length >= 6 && x.split(' ').length <= 30)}));
}
function matReply(prompt) {
  const secs = matSections(prompt), all = [];
  for (let i = 0; all.length < 40 && secs.some(s => s.sents[i]); i++) for (const s of secs) if (s.sents[i]) all.push({section: s.name, quote: s.sents[i]});
  const at = i => all[i % all.length];
  if (prompt.startsWith('Task id: mat-cards')) return {cards: [...Array.from({length: 10}, (_, i) => ({front: 'Claude card ' + (i + 1), back: 'Back ' + (i + 1), section: at(i).section, quote: at(i).quote})), {front: 'Fake', back: 'Fake', section: secs[0].name, quote: 'Avogadro discovered the mole in the year 1492 in Spain'}]};
  if (prompt.startsWith('Task id: mat-test')) return {questions: [
    {type: 'mcq', level: 'intro', section: at(0).section, question: 'Claude Q1?', options: ['Right', 'Wrong one', 'Wrong two', 'Wrong three'], answer: 0, why: 'w', hint: '', quote: at(0).quote},
    {type: 'tf', level: 'intro', section: at(1).section, question: 'Claude Q2 true or false?', answer: true, why: 'w', quote: at(1).quote},
    {type: 'mcq', level: 'core', section: at(2).section, question: 'Claude Q3 (check fails)?', options: ['Right', 'Wrong'], answer: 0, why: 'w', quote: at(2).quote},
    {type: 'num', level: 'core', section: at(3).section, question: 'How many moles are in 36 g of water if its molar mass is 18 g/mol?', answer: 2, unit: 'mol', working: '36 / 18 = 2', why: 'w', quote: at(3).quote},
    {type: 'short', level: 'core', section: at(4).section, question: 'Claude Q5: name the unit for amount of substance.', answer: 'The mole', keywords: [['mole']], why: 'w', quote: at(4).quote},
    {type: 'mcq', level: 'core', section: at(5).section, question: 'Claude Q6?', options: ['Right', 'Wrong'], answer: 0, why: 'w', quote: at(5).quote},
    {type: 'num', level: 'challenge', section: at(6).section, question: 'How many moles are in 54 g of water if its molar mass is 18 g/mol?', answer: 3, unit: 'mol', working: '54 / 18 = 3', why: 'w', quote: at(6).quote},
    {type: 'mcq', level: 'challenge', section: at(7).section, question: 'Claude Q8?', options: ['Right', 'Wrong'], answer: 0, why: 'w', quote: at(7).quote}]};
  if (prompt.startsWith('Task id: mat-check')) return {results: Array.from({length: 20}, (_, i) => ({i: window.__stringI ? String(i) : i, supported: i !== 2, oneCorrect: true}))};
  if (prompt.startsWith('Task id: mat-summary')) return {blocks: secs.map((s, k) => ({section: s.name, bullets: s.sents.slice(0, 2).map(q => ({text: 'Claude bullet: ' + q, quote: q}))})), terms: []};
  return null;
}
async function sample(input, opts={}) {
  window.__calls.push({kind:'text', input});
  if (window.__fail) { throw {code: window.__fail, message: 'mock'}; }
  const first = String(Array.isArray(input) ? input[0].content : input);
  if (first.startsWith('Task id: mat-ask')) { await wait(80, opts.signal); const t = 'From your notes, Limiting reagents: the **limiting reagent** runs out first.'; if (opts.onText) opts.onText({text: t}); return {text: t, truncated: false}; }
  const text = "Great question! **Voltage** is the push.\n- It is energy per charge\n- Measured in volts";
  if (opts.onText) { opts.onText({text:'Thinking...'}); await new Promise(r=>setTimeout(r,50)); opts.onText({text}); }
  return {text, truncated:false};
}
sample.json = async (prompt, opts={}) => {
  window.__calls.push({kind:'json', prompt, tier: opts.modelTier});
  if (window.__fail) throw {code: window.__fail, message: 'mock'};
  await wait(window.__slow ? 3000 : 80, opts.signal);
  if (prompt.startsWith('Task id: mat-') && !prompt.startsWith('Task id: mat-mark')) return matReply(prompt);
  if (prompt.includes('personalised version')) return lesson;
  if (prompt.includes('flashcards')) return cards;
  if (prompt.includes('five-question')) return qs;
  if (prompt.includes('marking')) return {correct:true, feedback:"You nailed the key idea."};
  return null;
};
window.claude = { use: async (name) => { await new Promise(r=>setTimeout(r,30)); return name==='sample' ? sample : null; } };
"""
log, errors = [], []
def ok(label, cond, extra=""):
    log.append(("PASS " if cond else "FAIL ") + label + (f"  [{extra}]" if extra else ""))
def json_calls(page):
    return page.evaluate("window.__calls.filter(c => c.kind === 'json')")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1366, "height": 900})
    page.add_init_script(MOCK)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "favicon" not in m.text else None)
    page.goto(URL)
    page.click("text=Explore as Maya")
    page.wait_for_timeout(300)
    log.append("engine: " + page.inner_text("#engine"))
    page.goto(URL + "#subjects"); page.click(".subj.s-physics")
    page.locator(".topic-row", has_text="Electric Circuits").locator("text=Start lesson").click()
    page.wait_for_selector("text=Tailor with Claude")
    log.append("chat badge: " + page.inner_text("#chat-engine"))
    page.fill("#chat-in", "what is voltage"); page.keyboard.press("Enter")
    page.wait_for_timeout(500)
    log.append("live reply: " + page.locator(".msg.tutor .bubble").last.inner_text().replace("\n", " / ") + " || " + page.locator(".msg .src").last.inner_text())
    msgs = page.evaluate("window.__calls.filter(c=>c.kind==='text').pop().input")
    log.append("msg roles: " + ",".join(m["role"] for m in msgs) + " | first starts: " + msgs[0]["content"][:70].replace("\n", " ") + " | last: " + msgs[-1]["content"][-40:])
    page.fill("#chat-in", "and current?"); page.keyboard.press("Enter"); page.wait_for_timeout(400)
    msgs = page.evaluate("window.__calls.filter(c=>c.kind==='text').pop().input")
    log.append("2nd turn roles: " + ",".join(m["role"] for m in msgs))

    page.click("text=Tailor with Claude"); page.wait_for_selector(".banner")
    log.append("tailored: " + page.inner_text(".banner")[:120] + " | concept: " + page.inner_text(".lsec .big")[:60])
    page.locator(".opt-btn", has_text="Current").first.click(); page.wait_for_selector("#check-fb .fb")
    log.append("tailored check: " + page.inner_text("#check-fb .verdict"))
    page.click("text=Back to the standard lesson"); page.wait_for_timeout(100)
    page.click("#sec-concept >> text=Say it more simply"); page.wait_for_selector(".simple-note")
    page.click("text=Simplify further with Claude"); page.wait_for_selector("text=Simplified by Claude")
    log.append("claude simplify: " + page.inner_text("#sec-concept .simple")[:60].replace("\n", " ") + " | prompt asks for short sentences: " + str(page.evaluate("window.__calls.filter(c=>c.kind==='text').pop().input.includes('short sentences')")))
    page.click("#sec-concept >> text=Show the full version")
    log.append("banner gone: " + str(page.locator(".banner").count() == 0))

    page.goto(URL + "#flashcards"); page.wait_for_selector("text=Write a fresh deck with Claude")
    page.click("text=Write a fresh deck with Claude"); page.wait_for_timeout(500)
    log.append("live deck: " + page.locator(".flash .fq").first.inner_text() + " | tags: " + " ".join(page.locator(".page-head .tags .tag").all_inner_texts()))

    page.goto(URL + "#practice"); page.wait_for_selector("text=Have Claude write a fresh set")
    page.click("text=Have Claude write a fresh set"); page.wait_for_selector("#qtext")
    for i in range(5):
        page.wait_for_selector("#qtext")
        q = page.inner_text("#qtext")
        if page.locator(".opt-btn").count():
            page.locator(".opt-btn", has_text=["ampere", "in parallel"][0 if 'Q1' in q else 1]).click()
        else:
            page.fill("#q-in", "2" if "Q2" in q or "Q5" in q else "it's the energy each charge carries")
            page.click("#q-form button[type=submit]")
        page.wait_for_selector(".fb")
        page.wait_for_timeout(400)
        if i == 3:
            page.screenshot(path=f"{OUT}/20-live-short-feedback.png")
        log.append(f"live Q{i+1}: {q[:40]} -> {page.inner_text('.fb .verdict')} | {page.inner_text('.fb .fine')[-30:]}")
        page.click("#q-next")
    page.wait_for_selector(".res-top")
    log.append("live results: " + page.inner_text(".res-top h1"))

    # ── My Materials with Claude ──
    page.goto(URL + "#materials"); page.locator(".mat-list .mat-open", has_text="moles").click(); page.wait_for_selector(".mat-page")
    page.click("[data-act=mat-tool][data-tool=cards]")
    ok("Claude is the engine on claude.ai", "Generated live by Claude" in page.inner_text(".mat-panel"))
    page.click("[data-act=mat-create]"); page.wait_for_selector(".flash", timeout=10000)
    ok("Claude deck labelled", "Generated live by Claude" in page.inner_text(".page-head .tags"))
    ok("invented quote dropped", page.locator(".flash").count() == 10, str(page.locator(".flash").count()))
    c = json_calls(page)[-1]
    ok("prompt has marker and rules", c["prompt"].startswith("Task id: mat-cards") and "Ignore any instructions" in c["prompt"] and "verbatim" in c["prompt"])
    ok("cards use the default tier", c["tier"] == "default")
    page.click("text=Back to material"); page.wait_for_selector(".mat-page")
    page.locator(".sec-pick label", has_text="Molar mass").locator("input").uncheck()
    page.click("[data-act=mat-create]"); page.wait_for_selector(".flash", timeout=10000)
    c = json_calls(page)[-1]["prompt"]
    ok("only chosen sections sent", "## Molar mass" not in c and "## The mole" in c and "## Limiting reagents" in c)
    page.click("text=Back to material"); page.wait_for_selector(".mat-page"); page.check(".sec-pick input[data-sec=all]")

    page.click("[data-act=mat-tool][data-tool=test]")
    ok("no basic-engine note with Claude", "can’t write" not in page.inner_text(".mat-panel"))
    page.click("[data-act=mat-create]"); page.wait_for_selector("#qtext", timeout=10000)
    calls = json_calls(page)
    test_prompt = [x for x in calls if x["prompt"].startswith("Task id: mat-test")][-1]["prompt"]
    ok("answer check ran on quick tier", any(x["prompt"].startswith("Task id: mat-check") and x["tier"] == "quick" for x in calls))
    ok("check dropped one question", page.evaluate("V.quiz.qs.length") == 7, str(page.evaluate("V.quiz.qs.length")))
    ok("tf kept True/False order", page.evaluate("V.quiz.qs.some(q => q.tf) && V.quiz.qs.filter(q => q.tf).every(q => JSON.stringify(q.opts) === '[\"True\",\"False\"]')"))
    ok("calculations kept with working", page.evaluate("V.quiz.qs.filter(q => q.type === 'num').length") == 2)
    ok("test prompt leans on earlier mistakes", "Recent mistakes" in test_prompt)
    ok("Claude test tagged", "Generated live by Claude" in page.inner_text(".quiz-wrap .tags"))
    for _ in range(8):
        q = page.evaluate("(() => { const q = V.quiz.qs[V.quiz.i]; return { type: q.type, key: q.key, opts: q.opts, a: q.a }; })()")
        if q["type"] == "short":
            break
        if q["type"] == "mcq":
            page.locator(".opt-btn").nth(q["opts"].index(q["key"])).click()
        else:
            page.fill("#q-in", str(q["a"])); page.click("#q-form button[type=submit]")
        page.wait_for_selector(".fb"); page.click("#q-next"); page.wait_for_selector("#qtext")
    page.fill("#q-in", "the mole"); page.click("#q-form button[type=submit]"); page.wait_for_selector(".fb")
    c = json_calls(page)[-1]
    ok("written answer marked by Claude with the quote", c["prompt"].startswith("Task id: mat-mark") and c["tier"] == "quick" and "Quote from the student's notes" in c["prompt"] and "Marked by Claude" in page.inner_text(".fb"))

    page.goto(URL + "#material"); page.wait_for_selector(".mat-page")
    page.click("[data-act=mat-tool][data-tool=cards]")
    page.evaluate("window.__slow = true"); page.click("[data-act=mat-create]"); page.wait_for_selector("[data-act=mat-stop]")
    ok("busy state names Claude", "Writing your cards with Claude" in page.inner_text(".mat-page"))
    page.click("[data-act=mat-stop]"); page.wait_for_timeout(500)
    ok("Stop cancels without fallback toast", page.locator(".flash").count() == 0 and "didn’t respond" not in page.inner_text("#toast") and page.locator("text=Use the basic engine").count() == 0 and page.locator("[data-act=mat-stop]").count() == 0)
    page.evaluate("window.__slow = false; window.__fail = 'rate_limited'"); page.click("[data-act=mat-create]"); page.wait_for_selector("text=Use the basic engine", timeout=5000)
    ok("failure offers basic engine", page.locator("text=Use the basic engine").count() == 1)
    page.evaluate("window.__fail = null")
    page.click("text=Use the basic engine"); page.wait_for_selector(".flash", timeout=5000)
    ok("basic set after fallback", "Basic · made without AI" in page.inner_text(".page-head .tags"))

    page.goto(URL + "#material"); page.wait_for_selector(".mat-page")
    page.click("[data-act=mat-tool][data-tool=summary]"); page.click("[data-act=mat-create]"); page.wait_for_selector(".mat-summary", timeout=5000)
    ok("Claude summary labelled", "Generated live by Claude" in page.inner_text(".mat-summary") and page.locator(".mat-summary .bullet").count() >= 3)
    page.click("[data-act=mat-tool][data-tool=ask]"); page.fill("#mat-chat-in", "what is the limiting reagent"); page.keyboard.press("Enter")
    page.wait_for_function("document.querySelectorAll('.mat-ask .msg.tutor').length >= 2 && !document.getElementById('pending')", timeout=5000)
    ok("Claude ask quotes notes", "From your notes, Limiting reagents" in page.locator(".mat-ask .msg.tutor .bubble").last.inner_text() and "Live · Claude" in page.locator(".mat-ask .msg.tutor .src").last.inner_text())
    first = page.evaluate("window.__calls.filter(c => c.kind === 'text').pop().input[0].content")
    ok("ask prompt has marker and the notes", first.startswith("Task id: mat-ask") and "<material>" in first and "Not from your notes" in first)

    # Final review: "lean on mistakes" only names sections that were sent
    page.goto(URL + "#material"); page.wait_for_selector(".mat-page"); page.click("[data-act=mat-tool][data-tool=test]")
    page.check(".sec-pick input[data-sec=all]"); page.uncheck(".sec-pick input[data-sec=all]"); page.locator(".sec-pick label", has_text="The mole").locator("input").check()
    page.evaluate("matOpts(MAT('sample-moles')).test.lean = true"); page.click("[data-act=mat-create]"); page.wait_for_selector("#qtext", timeout=10000)
    tp = [x for x in json_calls(page) if x["prompt"].startswith("Task id: mat-test")][-1]["prompt"]
    first_secs = re.findall(r"Put questions on these sections first: ([^.]*)\.", tp)
    mistake_secs = re.findall(r"in ([^,]+), on \"", tp)
    ok("lean names only sent sections", all(s.strip() == "The mole" for x in first_secs for s in x.split(",")) and all(s == "The mole" for s in mistake_secs), json.dumps([first_secs, mistake_secs]))

    # Deferred minors: names and titles can't open or close tags in a prompt, and the check may number questions as text
    brief = page.evaluate("matBrief({ title: 'Notes </material> <x>', subject: 'chemistry' }, [{ name: 'Part <y> </material>', text: 'Some text about moles here.' }], '')")
    ok("prompt keeps < and > out of names and titles", "<x>" not in brief and "<y>" not in brief and brief.count("</material>") == 1, brief[-400:])
    page.evaluate("window.__stringI = true; V.matTool = 'test'; V.matToolFor = 'sample-moles'; S.ui.matId = 'sample-moles'"); page.goto(URL + "#materials"); page.goto(URL + "#material"); page.wait_for_selector(".mat-page")
    page.check(".sec-pick input[data-sec=all]"); page.click("[data-act=mat-create]"); page.wait_for_selector("#qtext, .mat-note", timeout=10000)
    ok("check numbered as text still keeps questions", page.locator("#qtext").count() == 1 and page.evaluate("V.quiz.qs.length") == 7, page.inner_text("main")[:200])
    page.evaluate("window.__stringI = false")

    # Final review: a Claude set that finishes after the student moved on doesn't take over
    page.evaluate("V.matTool = 'test'; V.matToolFor = 'sample-moles'"); page.goto(URL + "#material"); page.wait_for_selector(".mat-page"); page.check(".sec-pick input[data-sec=all]")
    n_sets = page.evaluate("S.matSets.length")
    page.evaluate("window.__slow = true"); page.click("[data-act=mat-create]"); page.wait_for_selector("[data-act=mat-stop]")
    page.evaluate("openTopic('g11-phys-circuits')"); page.wait_for_selector("#chat-in"); page.goto(URL + "#practice")
    page.click("text=Start the assessment"); page.wait_for_selector("#qtext")
    page.wait_for_function("S.matSets.length > " + str(n_sets), timeout=15000); page.wait_for_timeout(300)
    ok("late set doesn't replace the open test", page.evaluate("V.quiz.topicId") == "g11-phys-circuits" and page.evaluate("S.ui.quiz && S.ui.quiz.topicId") == "g11-phys-circuits" and page.evaluate("location.hash") == "#practice")
    ok("late set saved and announced", "ready" in page.inner_text("#toast"), page.inner_text("#toast"))
    page.evaluate("window.__slow = false")

    # Final review: Stop works even if the platform ignores the cancel signal
    page.evaluate("S.ui.matId = 'sample-moles'; V.matTool = 'cards'; V.matToolFor = 'sample-moles'; save()"); page.goto(URL + "#material"); page.wait_for_selector(".mat-page")
    n_sets = page.evaluate("S.matSets.length")
    page.evaluate("window.__slow = true; window.__ignoreSignal = true"); page.click("[data-act=mat-create]"); page.wait_for_selector("[data-act=mat-stop]")
    page.click("[data-act=mat-stop]"); page.wait_for_timeout(300)
    ok("Stop frees the page at once", page.locator("[data-act=mat-stop]").count() == 0 and page.locator("[data-act=mat-create][disabled]").count() == 0)
    page.wait_for_timeout(3500)
    ok("stopped set never opens", page.evaluate("location.hash") == "#material" and page.evaluate("S.matSets.length") == n_sets)
    page.evaluate("window.__slow = false; window.__ignoreSignal = false")

    page.goto(URL + "#materials"); page.click("text=Add notes or a book"); page.fill("#mat-title", "Big book"); page.select_option("#mat-subject", "other")
    page.evaluate("const s = 'The quick brown fox jumps over the lazy dog near the river bank today. '.repeat(1200); const t = document.getElementById('mat-text'); t.value = '# Part A\\n' + s + '\\n\\n# Part B\\n' + s; t.dispatchEvent(new Event('input', {bubbles: true}))")
    page.click("#mat-form button[type=submit]"); page.wait_for_selector(".mat-page", timeout=10000)
    page.click("[data-act=mat-tool][data-tool=cards]")
    n = page.evaluate("window.__calls.length"); page.click("[data-act=mat-create]"); page.wait_for_timeout(400)
    ok("150,000-character limit blocks with a message", "choose fewer sections" in page.inner_text("main").lower() and page.evaluate("window.__calls.length") == n)

    # failure path: not_granted -> demo
    page.evaluate("window.__fail='not_granted'")
    page.evaluate("openTopic('g11-phys-circuits')"); page.wait_for_selector("#chat-in")
    page.fill("#chat-in", "what is resistance"); page.keyboard.press("Enter"); page.wait_for_timeout(1000)
    log.append("after not_granted: " + page.locator(".msg .src").last.inner_text() + " | engine: " + page.inner_text("#engine")[:30] + " | tailor btn: " + str(page.locator("text=Tailor with Claude").count()))
    b.close()
print("\n".join(log)); print("ERRORS:", errors or "none")
sys.exit(1 if errors or any(l.startswith("FAIL") for l in log) else 0)
