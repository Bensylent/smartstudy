import sys, json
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
async function sample(input, opts={}) {
  window.__calls.push({kind:'text', input});
  if (window.__fail) { throw {code: window.__fail, message: 'mock'}; }
  const text = "Great question! **Voltage** is the push.\n- It is energy per charge\n- Measured in volts";
  if (opts.onText) { opts.onText({text:'Thinking...'}); await new Promise(r=>setTimeout(r,50)); opts.onText({text}); }
  return {text, truncated:false};
}
sample.json = async (prompt) => {
  window.__calls.push({kind:'json', prompt: prompt.slice(-200)});
  if (window.__fail) throw {code: window.__fail, message: 'mock'};
  await new Promise(r=>setTimeout(r,80));
  if (prompt.includes('personalised version')) return lesson;
  if (prompt.includes('flashcards')) return cards;
  if (prompt.includes('five-question')) return qs;
  if (prompt.includes('marking')) return {correct:true, feedback:"You nailed the key idea."};
  return null;
};
window.claude = { use: async (name) => { await new Promise(r=>setTimeout(r,30)); return name==='sample' ? sample : null; } };
"""
log, errors = [], []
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

    # failure path: not_granted -> demo
    page.evaluate("window.__fail='not_granted'")
    page.goto(URL + "#tutor"); page.wait_for_selector("#chat-in")
    page.fill("#chat-in", "what is resistance"); page.keyboard.press("Enter"); page.wait_for_timeout(1000)
    log.append("after not_granted: " + page.locator(".msg .src").last.inner_text() + " | engine: " + page.inner_text("#engine")[:30] + " | tailor btn: " + str(page.locator("text=Tailor with Claude").count()))
    b.close()
print("\n".join(log)); print("ERRORS:", errors or "none")
