# My Materials: storage, the tab, the material page, progress and layout.
# Run: python test/materials.py http://127.0.0.1:8765/ <output folder>
import sys, os, re, json, zipfile
from playwright.sync_api import sync_playwright

URL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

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

PARA = "Bonds hold atoms together in every substance you meet. The type of bond depends on how the outer electrons are shared or moved between atoms, and that decides many of the properties of the substance. "
NOTES_WITH_HEADINGS = ("Intro to bonding\n" + PARA * 2 + "\n\n# Ionic bonds\nIonic bonds form when electrons move from a metal atom to a non-metal atom. " + PARA * 2
    + "\n\n# Covalent <b>markup</b> bonds\nA covalent bond is a shared pair of electrons between two non-metal atoms. " + PARA * 2)

def docx_bytes(blocks):
    W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
    def para(kind, text):
        style = '<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>' if kind == "h" else ""
        return f'<w:p>{style}<w:r><w:t xml:space="preserve">{text}</w:t></w:r></w:p>'
    body = "".join(para(k, t) for k, t in blocks)
    import io
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>')
        z.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        z.writestr("word/_rels/document.xml.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')
        z.writestr("word/styles.xml", f'<?xml version="1.0" encoding="UTF-8"?><w:styles {W}><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style></w:styles>')
        z.writestr("word/document.xml", f'<?xml version="1.0" encoding="UTF-8"?><w:document {W}><w:body>{body}</w:body></w:document>')
    return buf.getvalue()

def docx_table_bytes(rows):
    # A Word file with one intro paragraph and a two-column table, each cell holding a paragraph, as Word writes it.
    W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
    para = lambda t: f'<w:p><w:r><w:t xml:space="preserve">{t}</w:t></w:r></w:p>'
    body = para("Glossary of terms for this unit, set out in a table below for quick study and revision use.") + "<w:tbl>" + "".join(f"<w:tr><w:tc>{para(a)}</w:tc><w:tc>{para(d)}</w:tc></w:tr>" for a, d in rows) + "</w:tbl>"
    import io
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        z.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        z.writestr("word/document.xml", f'<?xml version="1.0" encoding="UTF-8"?><w:document {W}><w:body>{body}</w:body></w:document>')
    return buf.getvalue()

def make_fixtures(browser, out):
    long = "This paragraph is part of the test notes and is long enough to count as a real section of study material for the app. " * 4
    open(os.path.join(out, "waves.txt"), "w", encoding="utf-8").write("Unit 1 Waves\n" + "A wave is a disturbance that carries energy. " + long + "\nUnit 2 Sound\n" + "Sound is a longitudinal wave. " + long)
    open(os.path.join(out, "cells.md"), "w", encoding="utf-8").write("# Cell parts\nThe nucleus is the control centre of the cell. " + long + "\n\n# Membranes\nThe cell membrane controls what enters and leaves the cell. " + long + "\n\n# Organelles\nMitochondria are where respiration happens. " + long)
    pg = browser.new_page()
    chapters = "".join(f'<h1 style="page-break-before:always">Chapter {i} {name}</h1><p>{first} {long}</p>' for i, (name, first) in enumerate([("Forces", "A force is a push or a pull."), ("Motion", "Velocity is speed in a given direction."), ("Energy", "Energy is the ability to do work.")], 1))
    pg.set_content(f"<html><body style='font:14px serif'>{chapters}</body></html>")
    pg.pdf(path=os.path.join(out, "book.pdf"), outline=True, tagged=True)
    pg.set_content("<html><body><svg width='400' height='300'><rect x='20' y='20' width='300' height='200' fill='#ccc'/><circle cx='170' cy='120' r='60' fill='#888'/></svg></body></html>")
    pg.pdf(path=os.path.join(out, "scan.pdf"))
    pg.close()
    open(os.path.join(out, "genetics.docx"), "wb").write(docx_bytes([("h", "Genes"), ("p", "A gene is a section of DNA that codes for a protein. " + long), ("h", "Alleles"), ("p", "An allele is a version of a gene. " + long), ("h", "Inheritance"), ("p", "A dominant allele shows its effect with one copy. " + long)]))
    open(os.path.join(out, "old.doc"), "wb").write(b"\xd0\xcf\x11\xe0 not a real word file")

def answer_current(page, right=True):
    q = page.evaluate("(() => { const q = V.quiz.qs[V.quiz.i]; return { type: q.type, key: q.key, opts: q.opts, a: q.a }; })()")
    if q["type"] == "mcq":
        idx = q["opts"].index(q["key"]) if right else next(i for i, o in enumerate(q["opts"]) if o != q["key"])
        page.locator(".opt-btn").nth(idx).click()
    else:
        page.fill("#q-in", str(q["a"]) if right else "no idea")
        page.click("#q-form button[type=submit]")
    page.wait_for_selector(".fb")

def answer_all_material_questions(page):
    while True:
        answer_current(page)
        last = page.evaluate("V.quiz.i === V.quiz.qs.length - 1")
        page.click("#q-next")
        if last:
            break

def wait_reply(page, n):
    page.wait_for_function(f"document.querySelectorAll('.mat-ask .msg.tutor').length >= {n} && !document.getElementById('pending')", timeout=5000)

def last_reply(page):
    return page.locator(".mat-ask .msg.tutor .bubble").last.inner_text()

OLD_STATE = """{v:1, updatedAt:1, profile:{name:'Old',grade:11,subjects:['physics'],style:'steps',personality:'friendly',pace:'balanced'},
  record:{attempts:[],answers:[],mistakes:[],flash:{},activity:[]}, materials:[{id:'old1',title:'Old notes',subject:'physics',text:'# Circuits\\n' + 'Voltage is the energy per unit charge. '.repeat(30) + '\\n# Current\\n' + 'Current is the rate of flow of charge. '.repeat(30),at:1}], chats:{}, ui:{topicId:null}, settings:{live:true}}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1366, "height": 900})
    page = ctx.new_page()
    page.add_init_script(SPEECH)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "favicon" not in m.text else None)

    # ── Task 4: storage, migration and material topics ──
    page.goto(URL)
    page.evaluate(f"localStorage.setItem('smartstudy.v1', JSON.stringify({OLD_STATE}))")
    page.reload()
    page.wait_for_function("window.MatStore && MatStore.text('old1') && !('text' in JSON.parse(localStorage.getItem('smartstudy.v1')).materials[0])", timeout=8000)
    st = page.evaluate("JSON.parse(localStorage.getItem('smartstudy.v1'))")
    ok("migration removes text from S", "text" not in st["materials"][0])
    ok("migration adds sections", [s["name"] for s in st["materials"][0].get("sections", [])] == ["Circuits", "Current"], json.dumps(st["materials"][0].get("sections")))
    page.reload()
    page.wait_for_function("MatStore.text('old1') && MatStore.text('old1').includes('energy per unit charge')", timeout=8000)
    ok("text survives reload from IndexedDB", True)
    ok("old notes still feed the lesson", page.evaluate("relevantExcerpts(T('g11-phys-circuits'), 2).length") >= 1)

    ctx2 = b.new_context(); p2 = ctx2.new_page()
    p2.add_init_script("Object.defineProperty(window,'indexedDB',{value:undefined})")
    p2.on("pageerror", lambda e: errors.append("no-idb: " + str(e)))
    p2.goto(URL)
    p2.evaluate(f"localStorage.setItem('smartstudy.v1', JSON.stringify({OLD_STATE}))")
    p2.reload(); p2.wait_for_function("window.MatStore && MatStore.ready", timeout=8000); p2.evaluate("MatStore.ready"); p2.wait_for_timeout(300)
    ok("no IndexedDB keeps text in S", "text" in p2.evaluate("JSON.parse(localStorage.getItem('smartstudy.v1'))")["materials"][0])
    ok("no IndexedDB still reads the text", p2.evaluate("(MatStore.text('old1') || '').includes('energy per unit charge')"))
    p2.goto(URL + "#materials"); p2.click("text=Add notes or a book")
    ok("no IndexedDB: form says notes won't be kept", "until you close" in p2.inner_text("#mat-form"), p2.inner_text("#mat-form")[:300])
    p2.fill("#mat-title", "Temp notes"); p2.fill("#mat-text", "# Temp\n" + "Voltage is the energy per unit charge in a circuit. " * 10)
    p2.click("#mat-form button[type=submit]"); p2.wait_for_selector(".mat-page"); p2.reload(); p2.wait_for_timeout(800)
    p2.goto(URL + "#materials"); p2.wait_for_selector(".mat-list")
    ok("no IndexedDB: lost text named honestly", "Text not saved" in p2.locator(".mat-list li", has_text="Temp notes").inner_text(), p2.locator(".mat-list li", has_text="Temp notes").inner_text())
    p2.locator(".mat-list .mat-open", has_text="Temp notes").click(); p2.wait_for_selector(".mat-page")
    ok("no IndexedDB: page explains and offers no device story", "didn’t save" in p2.inner_text(".mat-page") and "another device" not in p2.inner_text(".mat-page"), p2.inner_text(".mat-page")[:300])
    ctx2.close()

    page.evaluate("localStorage.clear()"); page.reload(); page.click("text=Explore as Maya"); page.wait_for_selector(".hero h1")
    ok("sample material present", page.evaluate("S.materials.some(m => m.id === 'sample-moles' && m.sample && m.sections.length === 3)"))
    ok("sample sets present", page.evaluate("S.matSets.filter(s => s.matId === 'sample-moles' && s.engine === 'sample').length") == 3)
    ok("sample text served without storage", page.evaluate("(MatStore.text('sample-moles') || '').startsWith('# The mole')"))
    ok("material attempt not in overall", page.evaluate("assessedTopics().every(t => !String(t.id).startsWith('mat:'))"))
    ok("material attempt recorded", page.evaluate("S.record.attempts.some(a => a.topicId === 'mat:sample-moles' && a.score === 5 && a.total === 8 && a.sample)"))
    ok("material weak spots stay out of KB list", page.evaluate("weakConcepts().every(w => !w.topicId.startsWith('mat:'))"))
    ok("material weak spots available per material", page.evaluate("weakConcepts('mat:sample-moles')[0]?.concept") == "Limiting reagents")
    ok("TT resolves material topic", page.evaluate("TT('mat:sample-moles').sections.length") == 3)
    ok("T stays knowledge-base only", page.evaluate("T('mat:sample-moles') === undefined"))
    ok("sample flash record", page.evaluate("JSON.stringify([R().flash['mat:sample-moles'].known, R().flash['mat:sample-moles'].total])") == "[8,12]")
    ok("new tags exist", page.evaluate("srcTag('basic').includes('Basic · made without AI') && srcTag('sample').includes('Sample · made in advance by Claude')"))
    ok("chemistry lesson finds the sample notes", page.evaluate("relevantExcerpts(T('g11-chem-stoich'), 2).length") >= 1)

    # ── Task 5: the My Materials tab and library ──
    make_fixtures(b, OUT)
    page.goto(URL + "#home"); page.wait_for_selector(".hero h1")
    page.click("nav#nav >> text=My Materials"); page.wait_for_selector(".mat-lib")
    ok("tab sits between Learn and My progress", page.locator("nav#nav a span").all_inner_texts()[1:4] == ["Learn", "My Materials", "My progress"], str(page.locator("nav#nav a span").all_inner_texts()))
    ok("tab is marked current", page.locator("nav#nav a[aria-current=page]").inner_text().strip() == "My Materials")
    ok("library lists the sample", "Chemistry: moles and limiting reagents" in page.inner_text(".mat-list") and "Sample" in page.inner_text(".mat-list"))
    page.goto(URL + "#preferences"); page.wait_for_selector("#prefs-form")
    ok("Preferences no longer has the materials form", page.locator("#mat-form").count() == 0)
    ok("Preferences header renamed", page.inner_text(".page-head h1").strip() == "Preferences")
    page.goto(URL + "#materials"); page.click("text=Add notes or a book"); page.wait_for_selector("#mat-form")
    ok("subject list has Any subject and Other", page.locator("#mat-subject option").all_inner_texts()[-2:] == ["Any subject", "Other"], str(page.locator("#mat-subject option").all_inner_texts()))
    page.fill("#mat-title", "Bonding <img src=x onerror=window.__xss=1>")
    page.select_option("#mat-subject", "other")
    page.fill("#mat-text", NOTES_WITH_HEADINGS)
    page.wait_for_selector(".sec-edit li >> nth=2")
    ok("sections detected live", page.locator(".sec-edit li").count() == 3, str(page.locator(".sec-edit li").count()))
    ok("markup in a heading shows as text", "<b>markup</b>" in page.locator(".sec-edit li").nth(2).locator("input").input_value() and page.locator(".sec-edit b").count() == 0)
    page.locator(".sec-edit li").nth(0).locator("input").fill("Intro renamed")
    page.locator(".sec-edit li").nth(1).locator("text=Merge with next").click()
    ok("merge works", page.locator(".sec-edit li").count() == 2)
    ok("rename kept after merge", page.locator(".sec-edit li").nth(0).locator("input").input_value() == "Intro renamed")
    page.click("#mat-form button[type=submit]")
    page.wait_for_selector(".mat-page")
    ok("save opens the material page", "Bonding" in page.inner_text(".mat-page h1"))
    m = page.evaluate("S.materials.find(x => x.title.startsWith('Bonding'))")
    ok("saved with edited sections", [s["name"] for s in m["sections"]] == ["Intro renamed", "Ionic bonds"], json.dumps([s["name"] for s in m["sections"]]))
    ok("text stored on the device, not in S", "text" not in m and page.evaluate(f"(MatStore.text('{m['id']}') || '').includes('Ionic bonds form')"))
    page.goto(URL + "#materials")
    ok("markup shown as text, never run", page.evaluate("!window.__xss") and "<img" in page.inner_text(".mat-list"))
    ok("Other subject never feeds lessons", page.evaluate("materialsFor(T('g11-phys-circuits')).every(m => m.subject !== 'other') && materialsFor(T('g11-chem-stoich')).every(m => m.subject !== 'other')"))

    for f, want_sections, title in [("waves.txt", 2, "waves"), ("cells.md", 3, "cells"), ("book.pdf", 3, "book"), ("genetics.docx", 3, "genetics")]:
        page.goto(URL + "#materials"); page.click("text=Add notes or a book")
        page.set_input_files("#mat-file", os.path.join(OUT, f))
        try:
            page.wait_for_selector(".sec-edit li", timeout=20000)
        except Exception:
            pass
        n = page.locator(".sec-edit li").count()
        ok(f"{f} sections", n == want_sections, f"{n}: " + " | ".join(page.locator(".sec-edit li input").evaluate_all("els => els.map(e => e.value)")) + " :: " + page.inner_text("#file-status"))
        ok(f"{f} title from file name", page.input_value("#mat-title") == title)
        page.click("#mat-form button[type=submit]"); page.wait_for_selector(".mat-page")
    ok("pdf keeps its page count", page.evaluate("S.materials.find(m => m.title === 'book').pages") == 3)
    ok("sources recorded", page.evaluate("JSON.stringify(['waves','cells','book','genetics'].map(t => S.materials.find(m => m.title === t).source))") == '["txt","md","pdf","docx"]')

    # Bad files and limits (Review Focus 2)
    page.goto(URL + "#materials"); page.click("text=Add notes or a book")
    page.set_input_files("#mat-file", os.path.join(OUT, "scan.pdf"))
    page.wait_for_function("document.getElementById('file-status').textContent.length > 20 && !document.getElementById('file-status').textContent.startsWith('Reading')", timeout=20000)
    ok("scanned PDF explained", "paste the text" in page.inner_text("#file-status").lower(), page.inner_text("#file-status"))
    ok("scanned PDF leaves no sections", page.locator(".sec-edit li").count() == 0)
    page.set_input_files("#mat-file", os.path.join(OUT, "old.doc"))
    page.wait_for_timeout(200)
    ok(".doc refused with a fix", "Save it as .docx or PDF first." in page.inner_text("#file-status"), page.inner_text("#file-status"))
    n_before = page.evaluate("S.materials.length")
    page.fill("#mat-text", "Short.")
    page.click("#mat-form button[type=submit]"); page.wait_for_timeout(200)
    ok("too-short notes refused", "a few sentences" in page.inner_text("#toast") and page.evaluate("S.materials.length") == n_before)
    page.evaluate("document.getElementById('mat-text').value = 'x'.repeat(1500001); document.getElementById('mat-text').dispatchEvent(new Event('input', {bubbles: true}))")
    page.click("#mat-form button[type=submit]"); page.wait_for_timeout(300)
    ok("per-material limit named", "1,500,000" in page.inner_text("#toast"), page.inner_text("#toast"))
    ok("nothing saved over the limit", page.evaluate("S.materials.length") == n_before)
    page.goto(URL + "#materials")
    ok("draft cleared or kept without crash", page.locator(".mat-lib").count() == 1)

    # Removing
    page.locator(".mat-list li", has_text="waves").locator("text=Remove").click()
    ok("remove asks about results", page.locator(".modal").count() == 1 and "results" in page.inner_text(".modal").lower())
    page.locator(".modal button", has_text="Cancel").click()
    ok("cancel keeps it", page.locator(".mat-list li", has_text="waves").count() == 1)
    wid = page.evaluate("S.materials.find(m => m.title === 'waves').id")
    page.locator(".mat-list li", has_text="waves").locator("text=Remove").click()
    page.locator(".modal button", has_text="Remove everything").click(); page.wait_for_timeout(300)
    ok("remove everything deletes it", page.locator(".mat-list li", has_text="waves").count() == 0 and page.evaluate(f"!S.materials.some(m => m.id === '{wid}') && MatStore.text('{wid}') === null"))
    page.screenshot(path=f"{OUT}/m5-library.png", full_page=True)

    # ── Task 6: the material page and the four tools (basic engine) ──
    page.goto(URL + "#materials"); page.locator(".mat-list .mat-open", has_text="moles").click()
    page.wait_for_selector(".mat-page")
    ok("material page lists sections", page.locator(".sec-pick input[type=checkbox]").count() == 4)
    ok("material page crumbs", page.inner_text(".crumbs").startswith("My Materials"))
    ok("rename and remove buttons", page.locator(".mat-page [data-act=mat-rename]").count() == 1 and page.locator(".mat-page [data-act=mat-remove]").count() == 1)
    ok("sample sets listed", page.locator(".mat-sets li").count() == 3, str(page.locator(".mat-sets li").count()))
    ok("four tool buttons with aria-pressed", page.locator("[data-act=mat-tool][aria-pressed=false]").count() == 4)
    page.locator(".sec-pick label", has_text="Molar mass").locator("input").uncheck()
    ok("All unticks when a section is off", not page.is_checked(".sec-pick input[data-sec=all]"))
    page.check(".sec-pick input[data-sec=all]")
    ok("All ticks every section", page.locator(".sec-pick input:checked").count() == 4)

    # Flashcards
    page.click("[data-act=mat-tool][data-tool=cards]")
    ok("tool shows as pressed", page.get_attribute("[data-act=mat-tool][data-tool=cards]", "aria-pressed") == "true")
    ok("card number defaults to 12", page.input_value("#opt-n") == "12")
    ok("card styles offered", page.locator("input[name=opt-style]").count() == 4)
    page.uncheck(".sec-pick input[data-sec=all]")
    ok("no sections disables Create with a reason", page.is_disabled("[data-act=mat-create]") and "Choose at least one section" in page.inner_text(".mat-panel"))
    page.check(".sec-pick input[data-sec=all]")
    page.fill("#opt-n", "8"); page.click("[data-act=mat-create]")
    page.wait_for_selector(".flash")
    n_cards = page.locator(".flash").count()
    ok("basic deck opens with up to 8 cards", 4 <= n_cards <= 8, str(n_cards))
    ok("basic deck labelled", "Basic · made without AI" in page.inner_text(".page-head .tags"))
    ok("crumbs show My Materials", page.inner_text(".crumbs").startswith("My Materials"))
    ok("no Claude deck button for materials", page.locator("[data-act=deck-ai]").count() == 0)
    ok("deck saved as a set", page.evaluate("S.matSets.filter(s => s.matId === 'sample-moles' && s.kind === 'cards' && s.engine === 'basic').length") == 1)
    page.click(".flash[data-i='0']"); page.wait_for_timeout(300)
    ok("section named on the back", "From your notes" in page.inner_text(".flash.flipped"))
    page.click("[data-act=card-quote]")
    ok("quote toggle opens the quote", page.get_attribute("[data-act=card-quote]", "aria-expanded") == "true" and len(page.inner_text("#card-quote")) > 20)
    page.evaluate("window.__spoken = []")
    page.click("[data-act=listen-card]"); page.wait_for_timeout(300)
    ok("read-aloud works on material cards", len(page.evaluate("window.__spoken")) >= 1)
    page.screenshot(path=f"{OUT}/m6-cards.png")
    page.click("text=Back to material"); page.wait_for_selector(".mat-page")

    # Practice test
    page.click("[data-act=mat-tool][data-tool=test]")
    ok("question number defaults to 8", page.input_value("#opt-n") == "8")
    ok("calculation offered for chemistry", page.locator("#opt-type-num").count() == 1)
    ok("lean on mistakes ticked when there are mistakes", page.is_checked("#opt-lean"))
    ok("basic engine says what it can't write", "can’t write true or false or calculation questions" in page.inner_text(".mat-panel"))
    page.uncheck("#opt-type-num"); page.uncheck("#opt-type-tf")
    ok("note goes when those types are off", "can’t write" not in page.inner_text(".mat-panel"))
    page.click("[data-act=mat-create]"); page.wait_for_selector("#qtext")
    ok("leaning puts the weak section first", page.evaluate("V.quiz.qs[0].c") == "Limiting reagents")
    ok("test tagged basic", "Basic · made without AI" in page.inner_text(".quiz-wrap .tags"))
    page.click("text=Get a hint")
    ok("hint reminder points to the notes", "in your notes" in page.inner_text(".hints"), page.inner_text(".hints"))
    before = page.evaluate("JSON.stringify([overall(), subjectStats('chemistry').avg, topicMastery('g11-chem-stoich'), weakConcepts().length])")
    answer_current(page, right=False)
    ok("quote box in feedback", page.locator(".fb .from-notes").count() == 1)
    page.click("#q-next"); page.reload(); page.wait_for_selector("#qtext")
    ok("material test resumes after reload", page.evaluate("[V.quiz.i, V.quiz.topicId]") == [1, "mat:sample-moles"] and page.inner_text(".crumbs").startswith("My Materials"))
    answer_all_material_questions(page)
    page.wait_for_selector(".res-top")
    ok("results show the material score", "Material score" in page.inner_text(".res-top"))
    ok("results say Claude makes richer sets", "claude.ai" in page.inner_text(".quiz-wrap"))
    ok("review buttons point to the material", page.locator("[data-act=mat-read-sec]").count() >= 1)
    ok("next step goes back to the material", "Back to material" in page.inner_text(".next-card"))
    ok("KB mastery unchanged by material test", page.evaluate("JSON.stringify([overall(), subjectStats('chemistry').avg, topicMastery('g11-chem-stoich'), weakConcepts().length])") == before)
    ok("attempt recorded under the material", page.evaluate("S.record.attempts.filter(a => a.topicId === 'mat:sample-moles').length") == 2)
    page.screenshot(path=f"{OUT}/m6-results.png", full_page=True)
    page.locator("[data-act=mat-read-sec]").first.click(); page.wait_for_selector(".mat-page")
    ok("Read this section ticks one section", page.locator(".sec-pick input:not([data-sec=all]):checked").count() == 1)

    # Summary
    page.check(".sec-pick input[data-sec=all]")
    page.click("[data-act=mat-tool][data-tool=summary]"); page.click("[data-act=mat-create]")
    page.wait_for_selector(".mat-summary")
    ok("summary bullets", page.locator(".mat-summary .bullet").count() >= 3)
    ok("summary shows Listen and its engine tag", page.locator(".mat-summary [data-act=listen]").count() >= 1 and "Basic · made without AI" in page.inner_text(".mat-summary"))
    ok("summary terms table", page.locator(".mat-summary table tr").count() >= 3)
    n_sets = page.evaluate("S.matSets.length")
    ok("summary not saved until asked", page.evaluate("S.matSets.filter(s => s.kind === 'summary' && s.engine === 'basic').length") == 0)
    page.click(".mat-summary [data-act=mat-sum-save]")
    ok("summary saved on request", page.evaluate("S.matSets.length") == n_sets + 1)
    page.screenshot(path=f"{OUT}/m6-summary.png", full_page=True)
    page.locator(".mat-summary .bullet [data-act=mat-sec-only]").first.click()
    ok("bullet's section link ticks only that section", page.locator(".sec-pick input:not([data-sec=all]):checked").count() == 1)
    page.check(".sec-pick input[data-sec=all]")

    # Ask about it
    page.click("[data-act=mat-tool][data-tool=ask]")
    ok("ask chips", page.locator(".mat-ask .quick button").all_inner_texts() == ["Explain this section", "Give me an example", "What are the key terms?", "Quiz me on this"], str(page.locator(".mat-ask .quick button").all_inner_texts()))
    page.fill("#mat-chat-in", "what is the limiting reagent"); page.keyboard.press("Enter")
    wait_reply(page, 2)
    ok("basic ask quotes notes", "From your notes (Limiting reagents)" in last_reply(page), last_reply(page)[:120])
    ok("basic answer labelled", "Basic · made without AI" in page.locator(".mat-ask .msg.tutor .src").last.inner_text())
    page.locator(".mat-ask .quick button", has_text="What are the key terms?").click()
    wait_reply(page, 3)
    ok("key terms chip", "Key terms from your notes" in last_reply(page))
    ok("chat kept for the material", page.evaluate("S.chats['mat:sample-moles'].length") >= 5)
    page.screenshot(path=f"{OUT}/m6-ask.png", full_page=True)

    # Saved sets: open, retake, delete, rename
    page.locator(".mat-sets li", has_text="12 cards").filter(has_text="Sample").locator("[data-act=mat-set-open]").click(); page.wait_for_selector(".flash")
    ok("sample deck opens with its tag", "Sample · made in advance by Claude" in page.inner_text(".page-head .tags") and page.locator(".flash").count() == 12)
    page.click("text=Back to material"); page.wait_for_selector(".mat-page")
    page.locator(".mat-sets li", has_text="8 questions").filter(has_text="Sample").locator("[data-act=mat-set-open]").click(); page.wait_for_selector("#qtext")
    ok("retake keeps true or false in order", page.evaluate("V.quiz.qs.filter(q => q.tf).every(q => q.opts[0] === 'True' && q.opts[1] === 'False')") and page.evaluate("V.quiz.qs.some(q => q.tf)"))
    ok("sample test tagged", "Sample · made in advance by Claude" in page.inner_text(".quiz-wrap .tags"))
    page.goto(URL + "#material"); page.wait_for_selector(".mat-page")
    n_rows = page.locator(".mat-sets li").count()
    page.locator(".mat-sets li", has_text="Basic").first.locator("[data-act=mat-set-del]").click()
    page.locator(".modal button", has_text="Delete").click(); page.wait_for_timeout(200)
    ok("set deleted", page.locator(".mat-sets li").count() == n_rows - 1)
    page.click("[data-act=mat-rename]"); page.fill("#mat-rename-in", "Moles notes"); page.keyboard.press("Enter"); page.wait_for_timeout(200)
    ok("rename", page.inner_text(".mat-page h1").strip() == "Moles notes" and page.evaluate("MAT('sample-moles').title") == "Moles notes")
    page.click("[data-act=mat-rename]"); page.fill("#mat-rename-in", "Chemistry: moles and limiting reagents"); page.keyboard.press("Enter"); page.wait_for_timeout(200)

    # Focus mode: a material test still shows one question card with its Next button
    page.click("#a11y-btn"); page.locator("#a11y-panel label", has_text="One step at a time").locator("input").check(); page.keyboard.press("Escape")
    page.locator(".mat-sets li", has_text="8 questions").filter(has_text="Sample").locator("[data-act=mat-set-open]").click(); page.wait_for_selector("#qtext")
    answer_current(page)
    ok("focus mode material test", page.locator("#quiz section.card").count() == 1 and page.locator("#q-next").count() == 1)
    page.click("#a11y-btn"); page.locator("#a11y-panel label", has_text="One step at a time").locator("input").uncheck(); page.keyboard.press("Escape")

    # Review Focus 1: markup in a material stays text
    page.goto(URL + "#materials"); page.locator(".mat-list .mat-open", has_text="Bonding").click(); page.wait_for_selector(".mat-page")
    ok("markup title shown as text on the page", "<img" in page.inner_text(".mat-page h1"))
    page.click("[data-act=mat-tool][data-tool=cards]"); page.click("[data-act=mat-create]"); page.wait_for_timeout(400)
    ok("markup stays text on cards and crumbs", page.evaluate("!window.__xss") and "<img" in page.inner_text(".crumbs") and page.locator("main img").count() == 0)
    page.goto(URL + "#material"); page.wait_for_selector(".mat-page")
    page.click("[data-act=mat-tool][data-tool=ask]"); page.fill("#mat-chat-in", "<img src=x onerror=window.__xss=2> covalent bond"); page.keyboard.press("Enter")
    wait_reply(page, 2)
    ok("markup in a question stays text", page.evaluate("!window.__xss") and page.locator("main img").count() == 0)

    # Review Focus 5: notes the basic engine can't use
    page.goto(URL + "#materials"); page.click("text=Add notes or a book")
    page.fill("#mat-title", "Beach day"); page.select_option("#mat-subject", "other")
    page.fill("#mat-text", "We went to the beach on Saturday morning with my two cousins. The sand was hot, so we ran straight into the cold water and swam until lunch. Afterwards we ate sandwiches under a big umbrella and then walked home along the cliffs as the sun went down.")
    page.click("#mat-form button[type=submit]"); page.wait_for_selector(".mat-page")
    page.click("[data-act=mat-tool][data-tool=cards]"); page.click("[data-act=mat-create]"); page.wait_for_timeout(300)
    ok("too-little tip shown for cards", "enough clear definitions" in page.inner_text("main") and page.locator(".flash").count() == 0 and page.locator(".mat-page").count() == 1)
    page.click("[data-act=mat-tool][data-tool=test]")
    ok("no calculation for notes without units", page.locator("#opt-type-num").count() == 0)
    ok("lean on mistakes off with no mistakes", not page.is_checked("#opt-lean"))
    page.click("[data-act=mat-create]"); page.wait_for_timeout(300)
    ok("too-little tip shown for tests", "enough clear definitions" in page.inner_text(".mat-panel") and page.locator("#qtext").count() == 0)
    ok("no empty sets saved", page.evaluate("S.matSets.filter(s => MAT(s.matId)?.title === 'Beach day').length") == 0)

    # ── Task 7: progress, dashboard and missing text ──
    page.goto(URL + "#progress"); page.wait_for_selector(".prog-hero")
    ok("Your materials section", "Your materials" in page.inner_text("main"))
    sample_row = page.locator(".mat-prog", has_text="Chemistry: moles")
    ok("sample results row", sample_row.count() == 1)
    ok("last score shown", re.search(r"\d+ of \d+", sample_row.inner_text()) is not None, sample_row.inner_text()[:200])
    ok("cards known shown", "8 of 12" in sample_row.inner_text())
    top_weak = page.evaluate("weakConcepts('mat:sample-moles')[0]?.concept")
    ok("weakest section flagged for the material", bool(top_weak) and top_weak in sample_row.inner_text(), str(top_weak))
    ok("material attempts don't move subject stats", page.evaluate("""(() => { const a = [subjectStats('chemistry').avg, overall()]; const keep = S.record.attempts;
      S.record.attempts = keep.filter(x => !x.topicId.startsWith('mat:')); const b = [subjectStats('chemistry').avg, overall()]; S.record.attempts = keep; return JSON.stringify(a) === JSON.stringify(b); })()"""))
    ok("material tests counted in the hero", page.evaluate("S.record.attempts.length") == int(page.locator(".prog-hero .stat", has_text="Assessments taken").locator("b").inner_text()))
    sample_row.locator("[data-act=mat-rec-weak]").first.click(); page.wait_for_selector(".mat-page")
    ok("Practise opens the test tool on that section", page.get_attribute("[data-act=mat-tool][data-tool=test]", "aria-pressed") == "true" and page.locator(".sec-pick input:not([data-sec=all]):checked").count() == 1)
    ok("material page shows its focus areas", top_weak in page.inner_text(".mat-res"))
    page.check(".sec-pick input[data-sec=all]")
    page.goto(URL + "#home"); page.wait_for_selector(".hero h1")
    ok("dashboard material reminder", "Review cards still learning in Chemistry: moles" in page.inner_text("main"), page.inner_text(".grid-2 article").replace("\n", " ")[:300])
    ok("dashboard resume names the material test", "Finish your test on Chemistry: moles" in page.inner_text("main"))
    ok("at most three recommendations", page.locator(".grid-2 article").first.locator(".rec").count() <= 3)
    ok("recent activity shows material title", "Chemistry: moles" in page.inner_text(".act-list"))
    page.locator(".rec", has_text="Review cards still learning").locator("button").first.click(); page.wait_for_selector(".flash")
    ok("reminder opens the material's cards", page.inner_text(".crumbs").startswith("My Materials"))
    page.goto(URL + "#home"); page.wait_for_selector(".hero h1")
    page.locator(".rec", has_text="Finish your test on").locator("button").first.click(); page.wait_for_selector("#qtext")
    ok("resume carries on the material test", page.evaluate("V.quiz.topicId") == "mat:sample-moles" and page.evaluate("V.quiz.answers.length") >= 1)

    # Missing text (Review Focus 3): the cells notes from Task 5
    mid = page.evaluate("S.materials.find(m => m.title === 'cells').id")
    page.evaluate(f"MatStore.mem.delete('{mid}')"); page.goto(URL + "#materials"); page.wait_for_selector(".mat-lib")
    ok("another-device note in the library", "Text is on another device" in page.locator(".mat-list li", has_text="cells").inner_text())
    page.locator(".mat-list .mat-open", has_text="cells").click(); page.wait_for_selector(".mat-page")
    ok("another-device note on the page", "another device" in page.inner_text(".mat-page"))
    page.click("[data-act=mat-tool][data-tool=cards]")
    ok("Create disabled with a reason", page.locator("[data-act=mat-create][disabled]").count() == 1 and "another device" in page.inner_text(".mat-panel"))
    page.click("[data-act=mat-tool][data-tool=ask]"); page.locator(".mat-ask .quick button").first.click(); wait_reply(page, 2)
    ok("ask explains the text is elsewhere", "isn’t on this device" in last_reply(page))

    # Removed with results kept, while a test was saved part-way on it
    page.goto(URL + "#materials"); page.click("text=Add notes or a book")
    page.fill("#mat-title", "Forces notes"); page.select_option("#mat-subject", "physics")
    page.fill("#mat-text", "# Forces\nA force is a push or a pull on an object. Weight is the force of gravity on a mass. Friction is a force that opposes motion between surfaces. Tension is the pulling force in a rope or string. A newton is the unit of force.\n\n# Motion\nSpeed is the distance travelled per unit of time. Velocity is speed in a given direction. Acceleration is the rate of change of velocity. Inertia is the tendency of an object to resist changes in its motion. Momentum is the product of mass and velocity.")
    page.click("#mat-form button[type=submit]"); page.wait_for_selector(".mat-page")
    page.click("[data-act=mat-tool][data-tool=test]"); page.click("[data-act=mat-create]"); page.wait_for_selector("#qtext")
    answer_current(page, right=False); page.click("#q-next")
    fid = page.evaluate("S.ui.matId")
    page.goto(URL + "#home"); page.wait_for_selector(".hero h1")
    ok("resume card for the forces test", "Finish your test on Forces notes" in page.inner_text("main"))
    page.goto(URL + "#materials"); page.locator(".mat-list li", has_text="Forces notes").locator("text=Remove").click()
    page.locator(".modal button", has_text="Keep my results").click(); page.wait_for_timeout(300)
    n_err = len(errors)
    for v in ["home", "progress", "materials", "material", "practice", "flashcards"]:
        page.goto(URL + "#" + v); page.wait_for_timeout(200)
    ok("every view renders after removal", len(errors) == n_err, "; ".join(errors[n_err:]))
    page.goto(URL + "#progress"); page.wait_for_selector(".prog-hero")
    ok("kept results labelled", "Removed material" in page.inner_text("main"))
    ok("removed material keeps a results row", page.locator(".mat-prog", has_text="Forces notes").count() == 1 and "Removed" in page.locator(".mat-prog", has_text="Forces notes").inner_text())
    ok("part-way test cleared", page.evaluate("!S.ui.quiz || S.ui.quiz.topicId !== 'mat:" + fid + "'"))
    ok("no reminders for removed materials", page.evaluate(f"materialRecs().every(r => r.matId !== '{fid}')"))
    page.screenshot(path=f"{OUT}/m7-progress.png", full_page=True)

    # ── Task 9: layout at every width, and the privacy wording ──
    page.evaluate("S.ui.matId = 'sample-moles'; save()")
    page.goto(URL + "#material"); page.wait_for_selector(".mat-page")
    page.locator(".mat-sets li", has_text="cards").first.locator("[data-act=mat-set-open]").click(); page.wait_for_selector(".flash")
    page.goto(URL + "#material"); page.wait_for_selector(".mat-page")
    page.locator(".mat-sets li", has_text="8 questions").filter(has_text="Sample").locator("[data-act=mat-set-open]").click(); page.wait_for_selector("#qtext")
    page.goto(URL + "#material"); page.wait_for_selector(".mat-page"); page.click("[data-act=mat-tool][data-tool=test]")
    for label, setup in [("", "setA11y('size', 1); setA11y('focus', false)"), (", largest text", "setA11y('size', 1.5)"), (", focus mode", "setA11y('size', 1); setA11y('focus', true)")]:
        page.evaluate(setup)
        for name, vp in [("desktop", {"width": 1366, "height": 900}), ("tablet", {"width": 820, "height": 1180}), ("phone", {"width": 390, "height": 844})]:
            page.set_viewport_size(vp)
            for v in ["materials", "material", "flashcards", "practice", "progress"]:
                page.goto(URL + "#" + v); page.wait_for_timeout(200)
                ok(f"{v} no sideways scroll ({name}{label})", overflow(page) <= 0, str(overflow(page)))
            if name == "phone" and not label:
                page.goto(URL + "#material"); page.wait_for_timeout(200); page.screenshot(path=f"{OUT}/m9-material-phone.png", full_page=True)
    page.evaluate("setA11y('size', 1); setA11y('focus', false)")
    page.set_viewport_size({"width": 1366, "height": 900})
    page.goto(URL + "#preferences"); page.wait_for_timeout(300)
    data_txt = page.inner_text("main")
    ok("Your data says what is sent", "only the sections you choose" in data_txt and "three short passages" in data_txt, data_txt[-600:])

    # ── Final review fixes ──
    ok("Your data says chats sync and the full text stays", "chats" in data_txt and "full text of your notes stays on this device" in data_txt, data_txt[-500:])

    # Important 1: old-format notes, first load straight onto the My Materials tab
    ctx3 = b.new_context(); p3 = ctx3.new_page(); errs3 = []
    p3.on("pageerror", lambda e: errs3.append(str(e)))
    p3.goto(URL); p3.evaluate(f"localStorage.setItem('smartstudy.v1', JSON.stringify({OLD_STATE}))")
    p3.goto(URL + "#materials"); p3.reload(); p3.wait_for_timeout(1500)
    ok("old notes open straight on My Materials", not errs3 and p3.locator(".mat-list li").count() >= 1, "; ".join(errs3[:2]))
    ok("old notes migrated after loading on My Materials", p3.evaluate("JSON.parse(localStorage.getItem('smartstudy.v1')).materials.every(m => Array.isArray(m.sections) && !('text' in m))"))

    # Important 3: starting fresh or resetting clears the notes' text from this device
    idb = "new Promise(r => { const q = indexedDB.open('smartstudy', 1); q.onsuccess = () => { const a = q.result.transaction('materials').objectStore('materials').getAll(); a.onsuccess = () => r(a.result.map(x => x.id)); }; })"
    p3.click("nav#nav >> text=Preferences"); p3.wait_for_selector("#prefs-form")
    ok("notes stored before the reset", len(p3.evaluate(idb)) >= 1)
    p3.click("text=Start fresh with my own profile"); p3.click("text=Clear and start"); p3.wait_for_timeout(500)
    ok("Start fresh clears stored notes", p3.evaluate(idb) == [] and p3.evaluate("MatStore.mem.size") == 0, str(p3.evaluate(idb)))
    p3.goto(URL); p3.evaluate("localStorage.clear()"); p3.reload(); p3.click("text=Explore as Maya"); p3.goto(URL + "#materials"); p3.click("text=Add notes or a book")
    p3.fill("#mat-title", "Private notes"); p3.fill("#mat-text", "# Private\n" + "A diary is a book where you write what happens each day. " * 12)
    p3.click("#mat-form button[type=submit]"); p3.wait_for_selector(".mat-page")
    p3.goto(URL + "#preferences"); p3.click("text=Reset demo data"); p3.click("text=Reset to sample"); p3.wait_for_timeout(500)
    ok("Reset demo data clears stored notes", p3.evaluate(idb) == [], str(p3.evaluate(idb)))
    ctx3.close()

    # Important 5, Important 6 and 7: a watermarked scan, page offsets in a long PDF, Word tables
    longp = "This paragraph is part of the test notes and is long enough to count as a real section of study material for the app. " * 30
    pg = b.new_page()
    pg.set_content("<html><body style='font:14px serif'>" + "".join(f'<h1 style="page-break-before:always">Chapter {i} Topic{i}</h1><p>Start{i} of chapter. {longp}</p>' for i in range(1, 9)) + "</body></html>")
    pg.pdf(path=os.path.join(OUT, "long.pdf"), outline=True, tagged=True)
    pg.set_content("<html><body>" + "".join("<div style='page-break-after:always;height:900px'><svg width='400' height='300'><rect width='300' height='200' fill='#ccc'/></svg><p>Scanned with CamScanner</p></div>" for _ in range(12)) + "</body></html>")
    pg.pdf(path=os.path.join(OUT, "wm.pdf")); pg.close()
    open(os.path.join(OUT, "table.docx"), "wb").write(docx_table_bytes([("Mole", "The amount of substance with 6.022e23 particles"), ("Molar mass", "The mass of one mole of a substance")]))
    page.goto(URL + "#materials"); page.click("text=Add notes or a book")
    page.set_input_files("#mat-file", os.path.join(OUT, "wm.pdf"))
    page.wait_for_function("document.getElementById('file-status').textContent.length > 20 && !document.getElementById('file-status').textContent.startsWith('Reading')", timeout=20000)
    ok("watermarked scan explained", "paste the text" in page.inner_text("#file-status").lower(), page.inner_text("#file-status"))
    ok("watermarked scan leaves no sections", page.locator(".sec-edit li").count() == 0)
    page.set_input_files("#mat-file", os.path.join(OUT, "long.pdf")); page.wait_for_selector(".sec-edit li", timeout=30000)
    secs = page.evaluate("V.matDraft.sections.map(s => V.matDraft.text.slice(s.start, s.start + 20))")
    ok("each PDF section starts at its heading", len(secs) == 8 and all(s.startswith(f"Chapter {i}") for i, s in enumerate(secs, 1)), json.dumps(secs))
    page.set_input_files("#mat-file", os.path.join(OUT, "table.docx")); page.wait_for_function("V.matDraft && V.matDraft.source === 'docx'", timeout=20000)
    dtext = page.evaluate("V.matDraft.text")
    ok("Word table read once", dtext.count("Molar mass") == 1 and dtext.count("The mass of one mole") == 1 and "Mole | The amount" in dtext, json.dumps(dtext))
    page.goto(URL + "#home")

    # ── Deferred minors ──
    ok("pdf.js loads with an integrity check", page.evaluate("[...document.scripts].filter(s => /pdf(\\.worker)?\\.min\\.js$/.test(s.src)).every(s => s.integrity.startsWith('sha512-')) && [...document.scripts].some(s => /pdf\\.min\\.js$/.test(s.src))"))
    ok("mammoth loads with an integrity check", page.evaluate("[...document.scripts].some(s => /mammoth/.test(s.src) && s.integrity.startsWith('sha512-') && s.crossOrigin === 'anonymous')"))
    nested = page.evaluate("""(async () => { const keep = window.mammoth; window.mammoth = { convertToHtml: async () => ({ value: '<p>Intro paragraph for the list test.</p><ul><li>Outer point<ul><li>Inner point</li></ul></li></ul>' }) };
      try { return (await docxText(new File(['x'], 'x.docx'))).text; } finally { window.mammoth = keep; } })()""")
    ok("nested Word lists read once", nested.count("Inner point") == 1 and nested.count("Outer point") == 1, json.dumps(nested))

    page.evaluate("V.matDraft = null; V.matAdding = false"); page.goto(URL + "#materials"); page.click("text=Add notes or a book")
    page.fill("#mat-title", "Twice"); page.fill("#mat-text", "# First part\n" + "A cell is the basic unit of life in every living thing. " * 8 + "\n\n# Second part\n" + "A tissue is a group of similar cells working together. " * 8)
    page.wait_for_selector(".sec-edit li")
    names = page.locator(".sec-edit li input")
    for i in range(names.count()): names.nth(i).fill("Same name")
    page.evaluate("(() => { const f = document.getElementById('mat-form'); f.requestSubmit(); f.requestSubmit(); })()"); page.wait_for_selector(".mat-page")
    page.wait_for_timeout(400)
    ok("double submit saves once", page.evaluate("S.materials.filter(m => m.title === 'Twice').length") == 1)
    ok("same section names made unique", page.evaluate("(() => { const n = S.materials.find(m => m.title === 'Twice').sections.map(s => s.name); return new Set(n).size === n.length; })()"), page.evaluate("JSON.stringify(S.materials.find(m => m.title === 'Twice').sections.map(s => s.name))"))

    page.evaluate("S.ui.matId = 'sample-moles'; V.matTool = 'ask'; V.matToolFor = 'sample-moles'; save()"); page.goto(URL + "#materials"); page.goto(URL + "#material"); page.wait_for_selector(".mat-ask")
    page.check(".sec-pick input[data-sec=all]")
    n_t = page.locator(".mat-ask .msg.tutor").count()
    page.fill("#mat-chat-in", "what is the limiting reagent"); page.keyboard.press("Enter")
    page.locator(".sec-pick input:not([data-sec=all])").last.uncheck()
    page.wait_for_function("!V.busy", timeout=5000); page.wait_for_timeout(200)
    ok("chat reply shows after a redraw", page.locator(".mat-ask .msg.tutor").count() == n_t + 1 and page.locator("#pending").count() == 0, str(page.locator(".mat-ask .msg.tutor").count()))
    page.check(".sec-pick input[data-sec=all]"); page.uncheck(".sec-pick input[data-sec=all]"); page.fill("#mat-chat-in", "what is a mole"); page.keyboard.press("Enter")
    page.wait_for_function("!V.busy", timeout=5000); page.wait_for_timeout(200)
    ok("no sections ticked asks to tick one", "Tick at least one section" in page.locator(".mat-ask .msg.tutor .bubble").last.inner_text(), page.locator(".mat-ask .msg.tutor .bubble").last.inner_text())
    page.check(".sec-pick input[data-sec=all]")
    page.locator(".mat-ask .quick button", has_text="Quiz me").click(); page.wait_for_function("!V.busy", timeout=5000); page.wait_for_timeout(200)
    qtxt = page.locator(".mat-ask .msg.tutor .bubble").last.inner_text()
    ok("basic quiz hides the answer", "Type your answer" in qtxt and "answer is" not in qtxt, qtxt)
    page.fill("#mat-chat-in", "zzzz"); page.keyboard.press("Enter"); page.wait_for_function("!V.busy", timeout=5000); page.wait_for_timeout(200)
    ok("basic quiz checks the reply", page.locator(".mat-ask .msg.tutor .bubble").last.inner_text().startswith("Not quite"), page.locator(".mat-ask .msg.tutor .bubble").last.inner_text())

    page.click("[data-act=mat-rename]"); page.fill("#mat-rename-in", "Moles revision"); page.keyboard.press("Enter"); page.wait_for_timeout(200)
    page.evaluate("V.matTool = 'ask'; V.matToolFor = 'sample-moles'"); page.goto(URL + "#materials"); page.goto(URL + "#material"); page.wait_for_selector(".mat-ask")
    ok("chat greeting follows a rename", "Moles revision" in page.locator(".mat-ask .msg.tutor .bubble").first.inner_text(), page.locator(".mat-ask .msg.tutor .bubble").first.inner_text())
    page.click("[data-act=mat-rename]"); page.fill("#mat-rename-in", "Chemistry: moles and limiting reagents"); page.keyboard.press("Enter"); page.wait_for_timeout(200)
    page.goto(URL + "#materials"); page.locator(".mat-list li", has_text="Twice").first.locator("text=Remove").click()
    ok("Remove dialog says chats go too", "chats" in page.inner_text(".modal").split("Remove everything")[0].split("Keep my results")[-1] or "Keep my results removes the notes, the sets made from them and your chats" in page.inner_text(".modal"), page.inner_text(".modal"))
    page.locator(".modal button", has_text="Cancel").click()
    page.goto(URL + "#home")

    # __TASK8__

    b.close()

print("\n".join(log))
fails = [l for l in log if l.startswith("FAIL")]
print(f"\n{len(log) - len(fails)}/{len(log)} passed")
print("ERRORS:", errors or "none")
sys.exit(1 if fails or errors else 0)
