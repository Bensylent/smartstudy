// ════════════════════════ My Materials: storage ════════════════════════
// Material text lives in IndexedDB on this device. S keeps only metadata and saved sets, so the
// notes themselves never sync to the account. If IndexedDB fails, text is kept in memory only.
const MatStore = {
  ok: false, db: null, ready: null, mem: new Map(),
  init() {
    if (this.ready) return this.ready;
    this.ready = new Promise(done => {
      const finish = () => done();
      setTimeout(finish, 4000);
      try {
        if (!window.indexedDB) return finish();
        const rq = indexedDB.open('smartstudy', 1);
        rq.onupgradeneeded = () => { if (!rq.result.objectStoreNames.contains('materials')) rq.result.createObjectStore('materials', { keyPath: 'id' }); };
        rq.onerror = finish; rq.onblocked = finish;
        rq.onsuccess = () => {
          this.db = rq.result;
          try {
            const all = this.db.transaction('materials', 'readonly').objectStore('materials').getAll();
            all.onsuccess = () => { for (const r of all.result || []) if (r && typeof r.text === 'string') this.mem.set(r.id, r.text); this.ok = true; finish(); };
            all.onerror = finish;
          } catch (e) { finish(); }
        };
      } catch (e) { finish(); }
    });
    this.ready.then(() => { this.loaded = true; });
    return this.ready;
  },
  // Synchronous read: the sample's text ships with the app, the rest comes from the in-memory copy.
  text(id) {
    if (SAMPLE.material && id === SAMPLE.material.id) return SAMPLE.material.text;
    if (this.mem.has(id)) return this.mem.get(id);
    const m = S.materials.find(x => x.id === id);
    return m && typeof m.text === 'string' ? m.text : null;
  },
  tx(mode, fn) {
    return new Promise((res, rej) => {
      if (!this.ok || !this.db) return rej(new Error('no store'));
      try { const t = this.db.transaction('materials', mode); fn(t.objectStore('materials')); t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error || new Error('store')); }
      catch (e) { rej(e); }
    });
  },
  put(id, text) { this.mem.set(id, text); return this.tx('readwrite', st => st.put({ id, text })); },
  del(id) { this.mem.delete(id); return this.tx('readwrite', st => st.delete(id)).catch(() => { }); },
  // Deletes stored text for materials this profile no longer has: after a reset, a new profile, or a newer copy from the account.
  async prune() {
    await this.init();
    const keep = new Set(S.materials.map(m => m.id));
    for (const id of [...this.mem.keys()]) if (!keep.has(id)) await this.del(id);
  },
  // Moves notes saved by older versions (text inside S) into the store. Text leaves S only after the write succeeded.
  async migrate() {
    await this.init();
    let n = 0, changed = false;
    for (const m of S.materials) {
      if (typeof m.text !== 'string') continue;
      if (!m.sections) { m.sections = splitSections(m.text); m.chars = m.text.length; m.source ||= 'paste'; changed = true; }
      if (!this.ok) continue;
      try { await this.put(m.id, m.text); delete m.text; n++; changed = true; } catch (e) { }
    }
    if (changed) save();
    return n;
  }
};
window.MatStore = MatStore;
// The app runs inside a block, so its const and let names are not global. Tests read these through window.
for (const [k, get] of Object.entries({ S: () => S, V: () => V, T: () => T, TT: () => TT, R: () => R, srcTag: () => srcTag, MAT: () => MAT, MAT_ANY: () => MAT_ANY, docxText: () => docxText }))
  Object.defineProperty(window, k, { get, configurable: true });

// ════════════════════════ My Materials: lookups ════════════════════════
const MAT = id => S.materials.find(m => m.id === id && !m.removed);
const MAT_ANY = id => S.materials.find(m => m.id === id);
const matIdOf = topicId => String(topicId || '').startsWith('mat:') ? String(topicId).slice(4) : null;
// The chosen sections as { name, text }, in the material's order. All sections when ids is omitted.
function matParts(m, ids) {
  const text = MatStore.text(m.id); if (text == null) return [];
  return m.sections.filter(s => !ids || ids.includes(s.id)).map(s => ({ name: s.name, text: sectionText(text, s) }));
}
// A material shaped like a knowledge-base topic, so the flashcard and practice screens can open it.
function matTopic(topicId) {
  const m = MAT(matIdOf(topicId)); if (!m) return undefined;
  const text = MatStore.text(m.id) || '';
  return {
    id: 'mat:' + m.id, material: true, matId: m.id, title: m.title, subject: m.subject, grade: S.profile?.grade || 11,
    sections: m.sections.map(s => ({ c: s.name, text: text.slice(s.start, Math.min(s.end, s.start + 400)) })),
    terms: [], cards: [], qs: [], check: {}
  };
}
// A short name for any topic id: a built-in topic, a material, or a removed material whose results were kept.
function topicName(id) {
  const t = T(id); if (t) return shortTitle(t);
  const m = MAT(matIdOf(id)); if (m) return m.title;
  return matIdOf(id) ? 'Removed material' : 'Topic';
}
const subjectLabel = id => id === 'any' ? 'Any subject' : id === 'other' ? 'Other' : SUBJ(id)?.name || 'Other';

// Maya's sample material, its ready-made sets and her sample history on it.
function sampleMaterial(s, now, day) {
  const SM = SAMPLE.material; if (!SM) return;
  const at = now - SM.daysAgo * day, topicId = 'mat:' + SM.id, sections = splitSections(SM.text), ids = sections.map(x => x.id);
  s.materials.push({ id: SM.id, title: SM.title, subject: SM.subject, at, chars: SM.text.length, sections, source: 'paste', sample: true });
  s.matSets.push(
    { id: 'sample-cards', matId: SM.id, kind: 'cards', engine: 'sample', at: at + 60000, sections: ids, items: SM.sets.cards, note: '' },
    { id: 'sample-test', matId: SM.id, kind: 'test', engine: 'sample', at: at + 120000, sections: ids, items: SM.sets.test, note: '' },
    { id: 'sample-summary', matId: SM.id, kind: 'summary', engine: 'sample', at: at + 180000, sections: ids, items: [], summary: SM.sets.summary, note: '' });
  const h = SM.history.test, when = now - h.daysAgo * day; let score = 0; const wrong = [];
  for (const [qi, right, given] of h.answers) {
    const q = SM.sets.test[qi];
    s.record.answers.push({ topicId, concept: q.c, correct: right, at: when, src: 'assess' });
    if (right) score++; else { wrong.push(q.c); s.record.mistakes.push({ topicId, concept: q.c, q: q.q, given, correct: answerText(q), mis: q.mis || '', at: when }); }
  }
  const n = h.answers.length;
  s.record.attempts.push({ topicId, at: when, score, total: n, pct: pct(score, n), weak: [...new Set(wrong)], sample: true, src: 'sample', setId: 'sample-test' });
  s.record.activity.push({ type: 'assess', topicId, at: when, detail: `Practice test: ${score}/${n} correct` });
  const f = SM.history.flash, fw = now - f.daysAgo * day + 3600000;
  s.record.flash[topicId] = { known: f.known, total: f.total, at: fw };
  s.record.activity.push({ type: 'flash', topicId, at: fw, detail: `Flashcards: ${f.known} of ${f.total} known` });
}

// ════════════════════════ My Materials: the library ════════════════════════
const MAT_SUBJECTS = () => [...SUBJECTS.map(s => [s.id, s.name]), ['any', 'Any subject'], ['other', 'Other']];
const matEngine = () => AI.live() && S.settings.matEngine !== 'basic' ? 'live' : 'basic';
const fmtN = n => Number(n || 0).toLocaleString('en-US');
function engineSwitch() {
  const live = AI.live(), cur = matEngine();
  return `<fieldset class="mat-engine"><legend>Make sets with</legend><div class="seg">
    <label><input type="radio" name="mat-engine" value="claude" ${cur === 'live' ? 'checked' : ''} ${live ? '' : 'disabled'}><span>${ICON.spark} Claude</span></label>
    <label><input type="radio" name="mat-engine" value="basic" ${cur === 'basic' ? 'checked' : ''}><span>Basic (no AI)</span></label></div>
    <p class="fine">${live ? (cur === 'live' ? 'Claude writes cards, questions and summaries from the sections you choose, and checks every one against your notes.' : 'The basic engine builds sets from sentences in your notes, without AI. It works anywhere, but it can only make simpler questions.') : 'Claude works when SmartStudy is opened on claude.ai. Until then, the basic engine builds sets from sentences in your notes, without AI.'}</p></fieldset>`;
}
function matRow(m) {
  const missing = MatStore.loaded && !m.removed && MatStore.text(m.id) == null;
  const meta = [subjectLabel(m.subject), `${m.sections.length} section${m.sections.length === 1 ? '' : 's'}`, m.pages ? `${m.pages} pages` : '', `added ${ago(m.at).toLowerCase()}`].filter(Boolean).join(' · ');
  return `<li><button class="mat-open" data-act="mat-open" data-id="${esc(m.id)}"><span class="ico">${ICON.doc}</span><span><b>${esc(m.title)}</b><span class="meta">${esc(meta)}</span>${m.sample || missing ? `<span class="tags">${m.sample ? '<span class="tag sample">Sample</span>' : ''}${missing ? `<span class="tag warn">${m.unsaved ? 'Text not saved' : 'Text is on another device'}</span>` : ''}</span>` : ''}</span></button><button class="btn sm warn" data-act="mat-remove" data-id="${esc(m.id)}">Remove</button></li>`;
}
VIEW_FN.materials = function () {
  const list = S.materials.filter(m => !m.removed).sort((a, b) => b.at - a.at);
  return `<div class="mat-lib"><header class="page-head"><div><h1>My Materials</h1><p>Upload your notes or a book. Then make flashcards, practice tests and summaries from it, or ask questions about it.</p></div>
    <button class="btn" data-act="mat-add" aria-expanded="${!!V.matAdding}" aria-controls="mat-add">${ICON.upload} Add notes or a book</button></header>
  ${V.matAdding ? addPanel() : ''}
  <div class="grid-2 mat-top"><section class="card"><h2 style="margin-bottom:12px">Your materials</h2>${list.length ? `<ul class="mat-list">${list.map(matRow).join('')}</ul>` : `<div class="empty"><p><b>Add your first notes</b></p><p>Paste class notes, or upload a PDF, Word or text file. SmartStudy splits it into sections you can study one at a time.</p><button class="btn sm" data-act="mat-add">Add notes or a book</button></div>`}</section>
  <section class="card">${engineSwitch()}</section></div></div>`;
};
AFTER.materials = () => {
  const drop = document.getElementById('drop'); if (!drop) return;
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer?.files?.[0]; if (f) loadMaterialFile(f); });
  document.getElementById('mat-file').addEventListener('change', e => { const f = e.target.files?.[0]; if (f) loadMaterialFile(f); e.target.value = ''; });
  if (V.matAddFocus) { V.matAddFocus = false; document.getElementById('mat-title')?.focus(); }
};

// ── The add panel ──
function addPanel() {
  const d = V.matDraft ||= { title: '', subject: T(S.ui.topicId)?.subject || 'any', text: '', source: 'paste', sections: [], edited: false, hints: null };
  return `<form id="mat-form" class="card add-panel" aria-labelledby="add-h"><h2 id="add-h">Add notes or a book</h2>
    <div class="grid-2" style="gap:14px"><div class="field" style="margin:0"><label for="mat-title">Title</label><input id="mat-title" name="title" maxlength="80" placeholder="e.g. Unit 3 circuits notes" value="${esc(d.title)}"></div>
    <div class="field" style="margin:0"><label for="mat-subject">Subject</label><select id="mat-subject" name="subject">${MAT_SUBJECTS().map(([v, l]) => `<option value="${v}" ${d.subject === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
    <p class="fine">Notes tagged with a subject or Any subject also show up in matching built-in lessons. Notes tagged Other stay in My Materials.</p>
    ${MatStore.loaded && !MatStore.ok ? '<p class="banner warn-banner" role="note"><span>This browser isn’t saving files right now, so notes you add here last until you close the tab.</span></p>' : ''}
    <div class="drop" id="drop"><span style="color:var(--indigo)">${ICON.upload}</span><span style="flex:1;min-width:180px">Drop a PDF, Word (.docx), .txt or .md file here, or</span><label class="btn sm ghost" for="mat-file" tabindex="0">Choose a file</label><input id="mat-file" type="file" accept=".pdf,.docx,.txt,.md,.markdown,.doc,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"><span id="file-status" class="fine" aria-live="polite" style="width:100%">${esc(d.note || '')}</span></div>
    <div class="field" style="margin:0"><label for="mat-text">Notes</label><textarea id="mat-text" name="text" rows="9" placeholder="Paste class notes, a textbook chapter or a study guide…">${esc(d.text)}</textarea></div>
    <div id="sec-preview">${sectionEditor(d)}</div>
    <div class="row"><button class="btn" type="submit">Save material</button><button class="btn ghost" type="button" data-act="mat-add">Cancel</button><span class="fine">Up to ${fmtN(MAT_LIMITS.perMaterial)} characters (about ${MAT_LIMITS.pdfPages} pages) each. Notes are stored on this device.</span></div></form>`;
}
function sectionEditor(d) {
  if (!d.sections?.length) return '';
  const stale = d.secText !== d.text;
  return `<div class="sec-box"><div class="row" style="justify-content:space-between"><h3>Sections <span class="fine">(${d.sections.length})</span></h3><button type="button" class="btn sm ghost" data-act="sec-detect">Detect sections again</button></div>
    <p class="fine">${stale ? 'Your notes changed after you edited these. Press Detect sections again to update the list.' : 'You can study one section at a time later. Rename, merge or remove sections now.'}</p>
    <ol class="sec-edit">${d.sections.map((s, i) => `<li><span class="n" aria-hidden="true">${i + 1}</span><input aria-label="Name of section ${i + 1}" data-sec="${i}" maxlength="70" value="${esc(s.name)}"><span class="fine nw">${fmtN(s.end - s.start)} chars</span><span class="row">${i < d.sections.length - 1 ? `<button type="button" class="btn sm ghost" data-act="sec-merge" data-i="${i}">Merge with next</button>` : ''}${d.sections.length > 1 ? `<button type="button" class="btn sm warn" data-act="sec-del" data-i="${i}">Remove</button>` : ''}</span></li>`).join('')}</ol></div>`;
}
function detectSections(force) {
  const d = V.matDraft; if (!d) return;
  if (d.edited && !force) { refreshSecPreview(); return; }
  d.sections = d.text.trim().length >= 40 && d.text.length <= MAT_LIMITS.perMaterial ? splitSections(d.text, d.hints || {}) : [];
  d.secText = d.text; d.edited = false;
  refreshSecPreview();
}
function refreshSecPreview() { const el = document.getElementById('sec-preview'); if (el && V.matDraft) el.innerHTML = sectionEditor(V.matDraft); }
let secTimer = null;
function onDraftInput(e) {
  const f = e.target.form, d = V.matDraft; if (!d) return;
  if (e.target.dataset.sec != null) { d.sections[+e.target.dataset.sec].name = e.target.value; d.edited = true; return; }
  const g = n => f.elements.namedItem(n)?.value || '';
  d.title = g('title'); d.subject = g('subject') || d.subject;
  if (e.target.id === 'mat-text') { d.text = e.target.value; d.hints = null; clearTimeout(secTimer); secTimer = setTimeout(() => detectSections(false), 400); }
}

// ── Reading files ──
// Both libraries load from cdnjs with their published SRI hashes, so a changed file is refused.
const LIB_SRI = {
  'pdf.min.js': 'sha512-q+4liFwdPC/bNdhUpZx6aXDx/h77yEQtn4I1slHydcbZK34nLaR3cAeYSJshoxIOq3mjEf7xJE8YWIUHMn+oCQ==',
  'pdf.worker.min.js': 'sha512-BbrZ76UNZq5BhH7LL7pn9A4TKQpQeNCHOo65/akfelcIBbcVvYWOFQKPXIrykE3qZxYjmDX573oa4Ywsc7rpTw==',
  'mammoth.browser.min.js': 'sha512-5hAL8cCOeSztnaZ+3xjLAflXeSwJpGrdrH6McLq2Dtl0vfvCQw+jO9q652eMASTNAU8anRvrXnlW9QqzlfN2HA=='
};
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; const sri = LIB_SRI[src.split('/').pop()]; if (sri) { s.integrity = sri; s.crossOrigin = 'anonymous'; } s.onload = res; s.onerror = () => rej(new Error('load')); document.head.appendChild(s); }); }
const fileErr = msg => Object.assign(new Error(msg), { userMsg: msg });
async function pdfText(file) {
  const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  if (!window.pdfjsLib) await loadScript(base + 'pdf.min.js');
  if (!window.pdfjsWorker) await loadScript(base + 'pdf.worker.min.js'); // runs pdf.js on the page itself
  pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
  const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
  const n = Math.min(doc.numPages, MAT_LIMITS.pdfPages), pageStarts = [], pages = [];
  let text = '';
  for (let i = 1; i <= n; i++) {
    pageStarts.push(text.length);
    const st = document.getElementById('file-status'); if (st && i % 20 === 0) st.textContent = `Reading page ${i} of ${n}…`;
    const c = await (await doc.getPage(i)).getTextContent();
    const pg = c.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('').replace(/\u0000/g, '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
    pages.push(pg); text += pg + '\n\n';
  }
  // The PDF's own outline (bookmarks) gives the most reliable sections.
  const outline = [];
  try {
    const items = (await doc.getOutline()) || [], flat = [];
    for (const it of items) { flat.push(it); if (items.length < 3) for (const ch of it.items || []) flat.push(ch); }
    for (const it of flat) {
      const dest = typeof it.dest === 'string' ? await doc.getDestination(it.dest) : it.dest;
      if (!Array.isArray(dest) || !dest[0]) continue;
      const pi = await doc.getPageIndex(dest[0]); if (pi >= n) continue;
      const from = pageStarts[pi], to = pi + 1 < n ? pageStarts[pi + 1] : text.length;
      const at = text.slice(from, to).toLowerCase().indexOf(String(it.title || '').trim().toLowerCase().slice(0, 40));
      outline.push({ title: it.title, offset: at > 0 ? from + at : from });
    }
  } catch (e) { }
  const note = doc.numPages > MAT_LIMITS.pdfPages ? `This PDF has ${fmtN(doc.numPages)} pages. SmartStudy read the first ${MAT_LIMITS.pdfPages}. Split the PDF to use the rest.` : '';
  return { text, source: 'pdf', outline, pageStarts, pages: n, note, scan: scanLike(pages) };
}
// A scan has no text layer, but often carries the same stamp or page number on every page. Lines found on at least
// half the pages, and bare numbers, don't count as text. Under about 30 characters a page of the rest means a scan.
function scanLike(pages) {
  const lines = pages.map(p => [...new Set(p.split('\n').map(l => l.replace(/\s+/g, ' ').trim().toLowerCase()).filter(Boolean))]), seen = {};
  for (const pl of lines) for (const l of pl) seen[l] = (seen[l] || 0) + 1;
  const real = lines.flat().filter(l => !/^[\d\s.\-–|/]*$/.test(l) && !(pages.length >= 3 && seen[l] >= pages.length / 2));
  const chars = [...new Set(real)].join('').replace(/\s+/g, '').length;
  return chars < 40 || (pages.length >= 3 && chars / pages.length < 30);
}
async function docxText(file) {
  if (!window.mammoth) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.13.0/mammoth.browser.min.js');
  const r = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const dom = new DOMParser().parseFromString(r.value, 'text/html'), headings = [];
  let text = '';
  for (const el of dom.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,tr')) {
    if (el.closest('li') && el.tagName !== 'LI') continue;
    if (el.closest('td,th') && el.tagName !== 'TR') continue;
    const own = x => { const c = x.cloneNode(true); c.querySelectorAll('ul,ol').forEach(l => l.remove()); return c.textContent; };
    const t = (el.tagName === 'TR' ? [...el.cells].map(c => c.textContent.trim()).join(' | ') : el.tagName === 'LI' ? own(el) : el.textContent).replace(/\s+/g, ' ').trim();
    if (!t) continue;
    if (/^H[123]$/.test(el.tagName)) { if (text) text += '\n'; headings.push({ title: t, offset: text.length }); text += t + '\n'; }
    else text += (el.tagName === 'LI' ? '- ' : '') + t + (el.tagName === 'P' ? '\n\n' : '\n');
  }
  return { text, source: 'docx', headings };
}
async function readMaterialFile(file) {
  const name = file.name || 'file';
  if (/\.doc$/i.test(name) || file.type === 'application/msword') throw fileErr('Older Word files (.doc) can’t be read here. Save it as .docx or PDF first.');
  let r;
  if (/\.pdf$/i.test(name) || file.type === 'application/pdf') r = await pdfText(file);
  else if (/\.docx$/i.test(name)) r = await docxText(file);
  else if (/\.(txt|md|markdown)$/i.test(name) || (file.type || '').startsWith('text/')) r = { text: await file.text(), source: /\.(md|markdown)$/i.test(name) ? 'md' : 'txt' };
  else throw fileErr('That file type isn’t supported. Use a PDF, Word (.docx), .txt or .md file, or paste the text.');
  r.text = r.text.replace(/\u0000/g, '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n');
  if (r.scan || r.text.replace(/\s+/g, '').length < 40) throw fileErr(r.source === 'pdf' ? 'No readable text was found in this PDF. It may be a scan, which has no text layer. Paste the text instead, or use a PDF made from a document.' : 'No readable text was found in that file. Paste the text instead.');
  if (r.text.length > MAT_LIMITS.perMaterial) {
    const cut = r.text.lastIndexOf('\n', MAT_LIMITS.perMaterial);
    r.text = r.text.slice(0, cut > MAT_LIMITS.perMaterial * 0.9 ? cut : MAT_LIMITS.perMaterial);
    r.note = `This file is longer than ${fmtN(MAT_LIMITS.perMaterial)} characters, so SmartStudy kept the first part. Split the file to add the rest.`;
  }
  return r;
}
async function loadMaterialFile(file) {
  const st = document.getElementById('file-status'), name = file.name || 'file';
  if (!V.matDraft) return;
  st.textContent = `Reading ${name}…`;
  try {
    const r = await readMaterialFile(file), d = V.matDraft;
    const ti = document.getElementById('mat-title'), ta = document.getElementById('mat-text');
    Object.assign(d, { text: r.text, source: r.source, pages: r.pages, hints: { outline: r.outline, headings: r.headings, pageStarts: r.pageStarts }, edited: false });
    if (!ti.value) ti.value = name.replace(/\.[^.]+$/, '').slice(0, 80);
    d.title = ti.value;
    ta.value = r.text;
    detectSections(true);
    d.note = `Read ${fmtN(r.text.length)} characters${r.pages ? ` from ${r.pages} pages` : ''}. Check the sections below, then save.${r.note ? ' ' + r.note : ''}`;
    st.textContent = d.note;
  } catch (e) {
    st.textContent = e.userMsg || 'Couldn’t read that file here. Paste the text instead.';
    if (V.matDraft) { V.matDraft.sections = []; V.matDraft.note = ''; refreshSecPreview(); }
  }
}

// ── Saving and removing ──
async function saveMaterialDraft() {
  const d = V.matDraft; if (!d || V.matSaving) return null;
  V.matSaving = true;
  try { return await saveDraftNow(d); } finally { V.matSaving = false; }
}
async function saveDraftNow(d) {
  const f = document.getElementById('mat-form');
  if (f) { d.title = f.elements.title.value; d.subject = f.elements.subject.value; d.text = f.elements.text.value; }
  if (d.text.trim().length < 40) { toast('Add at least a few sentences of notes first.'); return null; }
  if (d.text.length > MAT_LIMITS.perMaterial) { toast(`These notes have ${fmtN(d.text.length)} characters. The limit is ${fmtN(MAT_LIMITS.perMaterial)} per material. Remove some sections or split them into two materials.`); return null; }
  if (d.secText !== d.text || !d.sections?.length) { d.sections = splitSections(d.text, d.hints || {}); d.secText = d.text; }
  // Removed sections leave the saved text, so they never reach Claude or the lessons.
  let text = d.text, sections = d.sections;
  const covers = sections.every((s, i) => i ? s.start === sections[i - 1].end : s.start === 0) && sections[sections.length - 1].end === text.length;
  if (!covers) {
    let at = 0; const parts = [];
    sections = sections.map(s => { const t = sectionText(d.text, s).trim(); const sec = { name: s.name, start: at, end: at + t.length }; parts.push(t); at += t.length + 2; return sec; });
    text = parts.join('\n\n');
    sections = sections.map((s, i) => ({ ...s, end: i < sections.length - 1 ? sections[i + 1].start : text.length }));
  }
  const seen = {};
  sections = sections.map((s, i) => {
    const base = String(s.name || '').trim().slice(0, 70) || `Part ${i + 1}`;
    let name = base, k = 1;
    while (seen[name.toLowerCase()]) name = `${base} (${++k})`;
    seen[name.toLowerCase()] = true;
    return { id: 's' + i, name, start: s.start, end: s.end };
  });
  const used = S.materials.filter(m => !m.removed && !m.sample).reduce((n, m) => n + (m.chars || 0), 0);
  if (used + text.length > MAT_LIMITS.total) { toast(`That would take your materials past ${fmtN(MAT_LIMITS.total)} characters, the most SmartStudy keeps on this device. Remove a material you no longer need first.`); return null; }
  const id = uid();
  let unsaved = false;
  try { await MatStore.put(id, text); }
  catch (e) {
    if (MatStore.ok) { MatStore.mem.delete(id); toast('This device is out of space for notes. Remove a material you no longer need, then try again.'); return null; }
    unsaved = true; toast('This browser isn’t saving files right now, so these notes last until you close the tab.');
  }
  const title = String(d.title || '').trim() || text.trim().slice(0, 40).replace(/\s+\S*$/, '') + '…';
  S.materials.unshift({ id, title: title.slice(0, 80), subject: d.subject || 'any', at: Date.now(), chars: text.length, sections, source: d.source || 'paste', ...(d.pages ? { pages: d.pages } : {}), ...(unsaved ? { unsaved: true } : {}) });
  V.matDraft = null; V.matAdding = false; V.deck = null; S.ui.matId = id; save();
  go('material');
  return id;
}
function removeMaterial(id, keepResults) {
  const m = MAT_ANY(id); if (!m) return;
  const tid = 'mat:' + id;
  if (V.matBusy?.matId === id) V.matBusy.ctl.abort('quiet');
  MatStore.del(id);
  lessonChunks.delete(id);
  S.matSets = S.matSets.filter(s => s.matId !== id);
  delete S.chats[tid];
  if (S.ui.quiz?.topicId === tid) delete S.ui.quiz;
  if (V.quiz?.topicId === tid) V.quiz = null;
  if (V.deck?.topicId === tid) V.deck = null;
  if (S.ui.topicId === tid) S.ui.topicId = null;
  if (S.ui.matId === id) S.ui.matId = null;
  if (keepResults) m.removed = true;
  else {
    S.materials = S.materials.filter(x => x.id !== id);
    const r = R(), keep = x => x.topicId !== tid;
    r.attempts = r.attempts.filter(keep); r.answers = r.answers.filter(keep); r.mistakes = r.mistakes.filter(keep); r.activity = r.activity.filter(keep);
    delete r.flash[tid];
  }
  save();
}

// ════════════════════════ My Materials: one material ════════════════════════
const MAT_TOOLS = [['cards', 'Flashcards', 'cards'], ['test', 'Practice test', 'quiz'], ['summary', 'Summary', 'doc'], ['ask', 'Ask about it', 'chat']];
const ENGINE_NAME = { live: 'Claude', basic: 'Basic', sample: 'Sample' };
const BASIC_CANT = 'The basic engine can’t write true or false or calculation questions. Claude can, on claude.ai.';
const ASK_CHIPS = [['explain', 'Explain this section'], ['example', 'Give me an example'], ['terms', 'What are the key terms?'], ['quiz', 'Quiz me on this']];
// The sections ticked on a material page, in the material's order. All of them until the student changes it.
function matSel(m) { const ids = m.sections.map(s => s.id), sel = V.matSel?.[m.id]; return sel ? ids.filter(id => sel.includes(id)) : ids; }
const matHasText = m => MatStore.text(m.id) != null;
const matToolOf = m => V.matToolFor === m.id ? V.matTool : null;
function matOpts(m) {
  V.matOpts ||= {};
  return (V.matOpts[m.id] ||= { cards: { n: 12, style: 'mix' }, test: { n: 8, types: { mcq: true, tf: true, short: true, num: true }, diff: 'mixed', lean: null }, summary: { length: 'short', format: 'both' } });
}
const calcOffered = (m, parts) => ['math', 'physics', 'chemistry'].includes(m.subject) || parts.some(p => hasUnits(p.text));
const clampN = (v, min, max, d) => { const x = Math.round(+v); return Number.isFinite(x) && x > 0 ? Math.max(min, Math.min(max, x)) : d; };
const optRadios = (name, legend, list, cur) => `<fieldset class="opt"><legend>${legend}</legend><div class="chipset">${list.map(([v, l]) => `<label class="chk"><input type="radio" name="${name}" value="${v}" ${cur === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
const optNum = (v, min, max, label) => `<div class="opt"><label for="opt-n">${label} <span class="fine">(${min} to ${max})</span></label><input type="number" id="opt-n" min="${min}" max="${max}" value="${esc(v)}" inputmode="numeric"></div>`;
const secId = (m, name) => m.sections.find(s => s.name === name)?.id;
const secBtn = (m, name) => { const id = secId(m, name); return id ? `<button type="button" class="sec-link" data-act="mat-sec-only" data-sec="${esc(id)}" aria-label="Tick only the section ${esc(name)}">${esc(name)}</button>` : `<span class="fine">${esc(name)}</span>`; };

VIEW_FN.material = function () {
  const m = MAT(S.ui.matId);
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="#materials">My Materials</a><span aria-hidden="true">/</span><span>${esc(m.title)}</span></nav>
  <div class="mat-page" id="mat-page">${matPageInner(m)}</div>`;
};
function matPageInner(m) {
  const meta = [subjectLabel(m.subject), `${m.sections.length} section${m.sections.length === 1 ? '' : 's'}`, m.pages ? `${m.pages} pages` : '', `${fmtN(m.chars)} characters`, `added ${ago(m.at).toLowerCase()}`].filter(Boolean).join(' · ');
  const sel = matSel(m), tool = matToolOf(m);
  const head = V.matRenaming === m.id
    ? `<form id="mat-rename-form" class="rename"><label class="sr" for="mat-rename-in">New title</label><input id="mat-rename-in" value="${esc(m.title)}" maxlength="80" autocomplete="off"><button class="btn sm" type="submit">Save</button><button class="btn sm ghost" type="button" data-act="mat-rename-cancel">Cancel</button></form>`
    : `<h1>${esc(m.title)}</h1>`;
  return `<header class="page-head"><div>${head}<p>${esc(meta)}</p></div><div class="row">${V.matRenaming === m.id ? '' : '<button class="btn sm ghost" data-act="mat-rename">Rename</button>'}<button class="btn sm warn" data-act="mat-remove" data-id="${esc(m.id)}">Remove</button></div></header>
  ${matHasText(m) ? '' : `<div class="banner warn-banner" role="note"><span>${m.unsaved ? 'This browser didn’t save the text of these notes, so it was lost when the tab closed. Saved sets still open here. To make new ones, add the notes again.' : 'The text of this material is on another device. Saved sets still open here, but new sets and answers need the device where you added it.'}</span></div>`}
  ${(() => { const st = materialStats(m.id); return st.last || st.total ? `<section class="card mat-res" aria-label="Your results"><div class="mat-stats">${statLine(st)}</div>${weakLine(m, st, true)}</section>` : ''; })()}
  <section class="card mat-study" aria-label="Study this material">
    <fieldset class="sec-pick"><legend>Sections</legend><div class="chipset">
      <label class="chk"><input type="checkbox" data-sec="all" ${sel.length === m.sections.length ? 'checked' : ''}><span>All</span></label>
      ${m.sections.map(s => `<label class="chk"><input type="checkbox" data-sec="${esc(s.id)}" ${sel.includes(s.id) ? 'checked' : ''}><span>${esc(s.name)}</span></label>`).join('')}</div></fieldset>
    <div class="mat-tools" role="group" aria-label="Study tools">${MAT_TOOLS.map(([id, label, ic]) => `<button type="button" class="btn ${tool === id ? '' : 'ghost'}" data-act="mat-tool" data-tool="${id}" aria-pressed="${tool === id}">${ICON[ic]} ${label}</button>`).join('')}</div>
    ${V.matBusy?.matId === m.id ? `<div class="row create-row busy" role="status"><span class="spin"></span><span>${V.matBusy.phase === 'check' ? 'Checking the answers with Claude…' : { cards: 'Writing your cards with Claude…', test: 'Writing your questions with Claude…', summary: 'Writing your summary with Claude…' }[V.matBusy.kind]}</span><button type="button" class="btn sm ghost" data-act="mat-stop">Stop</button></div>` : ''}
    ${tool ? `<div class="mat-panel" id="mat-panel">${toolPanel(m, tool, sel)}</div>` : ''}
  </section>
  ${savedSets(m)}`;
}
function toolPanel(m, tool, sel) {
  if (tool === 'ask') return askPanel(m);
  const parts = matParts(m, sel), o = matOpts(m), engine = matEngine();
  const why = !matHasText(m) ? (m.unsaved ? 'The text of these notes wasn’t saved. Add them again to make new sets.' : 'The text of this material is on another device, so new sets can only be made there.') : !sel.length ? 'Choose at least one section.' : '';
  let fields = '', note = '';
  if (tool === 'cards') fields = optNum(o.cards.n, 5, 30, 'Number of cards') + optRadios('opt-style', 'Card style', [['mix', 'A mix'], ['term', 'Term and meaning'], ['qa', 'Question and answer'], ['blank', 'Fill in the blank']], o.cards.style);
  if (tool === 'test') {
    const calc = calcOffered(m, parts), weak = weakConcepts('mat:' + m.id), lean = o.test.lean ?? weak.length > 0;
    const types = [['mcq', 'Multiple choice'], ['tf', 'True or false'], ['short', 'Short written answer'], ...(calc ? [['num', 'Calculation']] : [])];
    fields = optNum(o.test.n, 5, 20, 'Number of questions')
      + `<fieldset class="opt"><legend>Question types</legend><div class="chipset">${types.map(([k, l]) => `<label class="chk"><input type="checkbox" id="opt-type-${k}" value="${k}" ${o.test.types[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`
      + optRadios('opt-diff', 'Difficulty', [['mixed', 'Mixed'], ['intro', 'Warm-up'], ['core', 'Core'], ['challenge', 'Challenge']], o.test.diff)
      + `<div class="opt"><label class="switch"><input type="checkbox" id="opt-lean" ${lean ? 'checked' : ''}><span><b>Lean on what I got wrong before</b><br><span class="fine">${weak.length ? `Questions on ${listJoin(weak.slice(0, 2).map(w => esc(w.concept)))} come first.` : 'No mistakes on this material yet.'}</span></span></label></div>`;
    if (engine === 'basic' && (o.test.types.tf || (calc && o.test.types.num))) note = BASIC_CANT;
  }
  if (tool === 'summary') fields = optRadios('opt-len', 'Length', [['short', 'Short (one screen)'], ['detailed', 'Detailed (a revision sheet)']], o.summary.length)
    + optRadios('opt-format', 'Format', [['both', 'Bullets and key terms'], ['bullets', 'Bullet points'], ['terms', 'Key terms table']], o.summary.format);
  const nt = V.matNote?.matId === m.id && V.matNote.tool === tool ? V.matNote : null, shownNote = nt?.text || '';
  return `<form id="mat-opts" class="mat-opts" data-tool="${tool}">${fields}</form>
    ${note ? `<p class="fine opt-note">${note}</p>` : ''}
    ${shownNote ? `<div class="banner mat-note" role="status"><span>${esc(shownNote)}</span>${nt.retry || nt.fallback ? `<span class="row">${nt.retry ? '<button type="button" class="btn sm" data-act="mat-create">Try again</button>' : ''}${nt.fallback ? '<button type="button" class="btn sm ghost" data-act="mat-basic">Use the basic engine</button>' : ''}</span>` : ''}</div>` : ''}
    <div class="row create-row"><button class="btn" type="button" data-act="mat-create" ${why || V.matBusy ? 'disabled' : ''}>Create</button>${srcTag(engine)}${why ? `<span class="fine">${why}</span>` : ''}</div>
    ${tool === 'summary' && V.matSummary?.matId === m.id ? summaryHTML(m) : ''}`;
}
function readMatOpts(m) {
  const f = document.getElementById('mat-opts'); if (!f || !m) return;
  const o = matOpts(m), tool = f.dataset.tool, val = n => f.querySelector(`[name=${n}]:checked`)?.value, num = f.querySelector('#opt-n');
  if (tool === 'cards') { if (num) o.cards.n = num.value; o.cards.style = val('opt-style') || o.cards.style; }
  if (tool === 'test') {
    if (num) o.test.n = num.value;
    for (const k of ['mcq', 'tf', 'short', 'num']) { const c = f.querySelector('#opt-type-' + k); if (c) o.test.types[k] = c.checked; }
    o.test.diff = val('opt-diff') || o.test.diff; o.test.lean = !!f.querySelector('#opt-lean')?.checked;
  }
  if (tool === 'summary') { o.summary.length = val('opt-len') || o.summary.length; o.summary.format = val('opt-format') || o.summary.format; }
}
function refreshMat(focusSel) {
  const el = document.getElementById('mat-page'), m = MAT(S.ui.matId); if (!el || !m) return;
  el.innerHTML = matPageInner(m);
  if (focusSel) document.querySelector(focusSel)?.focus({ preventScroll: true });
}
function onSecPick(e) {
  const m = MAT(S.ui.matId), sec = e.target.dataset.sec; if (!m || !sec) return;
  let sel = matSel(m);
  if (sec === 'all') sel = e.target.checked ? m.sections.map(s => s.id) : [];
  else sel = e.target.checked ? [...sel, sec] : sel.filter(x => x !== sec);
  (V.matSel ||= {})[m.id] = sel; V.matNote = null;
  refreshMat(`.sec-pick input[data-sec="${CSS.escape(sec)}"]`);
}
function onMatOpts(e) {
  const m = MAT(S.ui.matId); readMatOpts(m); V.matNote = null;
  if (e.target.type === 'number') return;
  refreshMat(e.target.id ? '#' + e.target.id : `#mat-opts [name="${e.target.name}"][value="${e.target.value}"]`);
}
// Makes a set with the chosen tool. Cards and tests are saved and opened; a summary shows on the page until saved.
async function runTool(kind, forceEngine) {
  const m = MAT(S.ui.matId); if (!m || !kind || kind === 'ask' || V.matBusy) return;
  readMatOpts(m);
  const sel = matSel(m), parts = matParts(m, sel), o = matOpts(m);
  if (!parts.length) { toast(matHasText(m) ? 'Choose at least one section.' : 'The text of this material is on another device.'); return; }
  V.matNote = null;
  const engine = forceEngine || matEngine(), n = kind === 'cards' ? clampN(o.cards.n, 5, 30, 12) : clampN(o.test.n, 5, 20, 8);
  const weakAll = weakConcepts('mat:' + m.id), lean = o.test.lean ?? weakAll.length > 0, weak = lean ? weakAll.map(w => w.concept).filter(c => parts.some(p => p.name === c)) : [];
  let types = [];
  if (kind === 'test') {
    types = Object.keys(o.test.types).filter(k => o.test.types[k] && (k !== 'num' || calcOffered(m, parts)));
    if (!types.length) { toast('Tick at least one question type.'); return; }
    if (engine === 'basic' && !types.some(t => t === 'mcq' || t === 'short')) { toast('The basic engine needs multiple choice or short written answers. Tick one of those.'); return; }
  }
  let res;
  if (engine === 'live') {
    res = await claudeTool(m, kind, parts, { n, style: o.cards.style, types, difficulty: o.test.diff, lean, weak, length: o.summary.length, format: o.summary.format });
    if (!res || !MAT(m.id)) return;
    // Claude can take a minute. If the student has moved on, the result waits for them instead of taking over the screen.
    const here = route() === 'material' && S.ui.matId === m.id;
    if (kind === 'summary') {
      if (here) showSummary(m, engine, sel, res);
      else { V.matSummary = { matId: m.id, engine, sections: sel, summary: { blocks: res.blocks, terms: res.terms }, setId: null }; toast(`Your summary of “${m.title}” is ready in My Materials.`); }
      return;
    }
    if (!here) {
      S.matSets.push({ id: 'set-' + uid(), matId: m.id, kind, engine, at: Date.now(), sections: sel, items: res.items, note: res.note || '' }); save();
      toast(`Your ${kind === 'cards' ? 'flashcards' : 'practice test'} on “${m.title}” ${kind === 'cards' ? 'are' : 'is'} ready in My Materials.`);
      return;
    }
  } else if (kind === 'cards') res = basicCards(parts, { n, style: o.cards.style });
  else if (kind === 'test') res = basicTest(parts, { n, types, difficulty: o.test.diff, weak });
  else {
    const s = basicSummary(parts, { length: o.summary.length, format: o.summary.format });
    if (!s.blocks.length && !s.terms.length) res = { items: [], note: TOO_LITTLE };
    else { showSummary(m, engine, sel, s); return; }
  }
  if (!res.items.length) { V.matNote = { matId: m.id, tool: kind, text: res.note || TOO_LITTLE }; refreshMat('[data-act=mat-create]'); return; }
  const set = { id: 'set-' + uid(), matId: m.id, kind, engine, at: Date.now(), sections: sel, items: res.items, note: res.note || '' };
  S.matSets.push(set); save();
  openSet(set.id);
  if (res.note) toast(res.note);
}
function showSummary(m, engine, sel, s) {
  V.matSummary = { matId: m.id, engine, sections: sel, summary: { blocks: s.blocks, terms: s.terms }, setId: null };
  refreshMat(); document.getElementById('mat-summary')?.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' });
}
// Runs one Claude request with a Stop button. Returns the checked result, or null after a stop, a failure or too few items.
async function claudeTool(m, kind, parts, opts) {
  const chars = matChars(parts);
  if (chars > MAT_LIMITS.toClaude) { V.matNote = { matId: m.id, tool: kind, text: `These sections have ${fmtN(chars)} characters. Claude can take ${fmtN(MAT_LIMITS.toClaude)} at a time, so choose fewer sections, or use the basic engine.`, fallback: true }; refreshMat(); return null; }
  const ctl = new AbortController();
  V.matBusy = { matId: m.id, kind, ctl, phase: 'write' }; refreshMat('[data-act=mat-stop]');
  let res;
  // Stop wins at once, even if the platform keeps working on the request after the signal.
  const stopped = new Promise((_, rej) => ctl.signal.addEventListener('abort', () => rej(new Error('stopped')), { once: true }));
  const mine = () => V.matBusy?.ctl === ctl;
  try {
    const work = kind === 'cards' ? claudeCards(m, parts, opts, ctl.signal)
      : kind === 'test' ? claudeTest(m, parts, { ...opts, onCheck: () => { if (mine()) { V.matBusy.phase = 'check'; refreshMat('[data-act=mat-stop]'); } } }, ctl.signal)
      : claudeSummary(m, parts, opts, ctl.signal);
    res = await Promise.race([work, stopped]);
  } catch (e) {
    if (mine()) V.matBusy = null;
    // A "quiet" stop comes from removing the material or resetting, so there is nothing to tell the student.
    if (ctl.signal.aborted) { if (ctl.signal.reason !== 'quiet') { toast('Stopped.'); refreshMat('[data-act=mat-create]'); } return null; }
    if (e?.code) AI.fail(e); else toast('Claude’s answer came back incomplete.');
    V.matNote = { matId: m.id, tool: kind, text: 'Claude couldn’t make this just now.', fallback: true, retry: AI.live() };
    refreshMat(); return null;
  }
  if (mine()) V.matBusy = null;
  const few = kind === 'summary' ? !res.blocks.length && !res.terms.length : res.items.length < 4;
  if (few) { V.matNote = { matId: m.id, tool: kind, text: `Claude’s ${kind === 'summary' ? 'summary' : 'set'} didn’t pass the checks.`, fallback: true, retry: true }; refreshMat(); return null; }
  if (kind !== 'summary') res.note = claudeNote(kind, res);
  else if (res.dropped) toast(`${res.dropped} point${res.dropped === 1 ? ' was' : 's were'} left out because their quotes weren’t found in your notes.`);
  return res;
}
function claudeNote(kind, r) {
  const wrote = r.items.length + r.dropped + (r.removedByCheck || 0), out = [];
  if (r.dropped && r.dropped > wrote / 3) out.push(`Claude wrote ${wrote}. ${r.dropped} ${r.dropped === 1 ? 'was' : 'were'} removed because their quotes weren’t found in your notes.`);
  if (r.removedByCheck) out.push(`${r.removedByCheck} question${r.removedByCheck === 1 ? ' was' : 's were'} removed by the answer check.`);
  if (kind === 'test' && r.checked === false) out.push('The answer check couldn’t run, so these questions weren’t double-checked.');
  return out.join(' ');
}
// Opens a saved set: cards in the flashcard screen, a test in the practice screen, a summary on the material page.
function openSet(id) {
  const s = S.matSets.find(x => x.id === id), t = s && TT('mat:' + s.matId); if (!t) return;
  S.ui.matId = s.matId;
  if (s.kind === 'cards') { S.ui.topicId = t.id; V.deck = { ...newDeck(t, s.items.map(c => ({ ...c }))), setId: s.id }; save(); go('flashcards'); }
  else if (s.kind === 'test') { S.ui.topicId = t.id; V.quiz = { topicId: t.id, qs: s.items.map(prepQ), i: 0, answers: [], hints: {}, phase: 'q', src: s.engine, setId: s.id }; saveQuizDraft(); go('practice'); }
  else {
    V.matSummary = { matId: s.matId, engine: s.engine, sections: s.sections, summary: s.summary, setId: s.id };
    V.matTool = 'summary'; V.matToolFor = s.matId; save();
    if (route() === 'material') refreshMat(); else go('material');
  }
}
function savedSets(m) {
  const sets = S.matSets.filter(s => s.matId === m.id).sort((a, b) => b.at - a.at);
  const what = s => s.kind === 'cards' ? `Flashcards · ${s.items.length} cards` : s.kind === 'test' ? `Practice test · ${s.items.length} questions` : `Summary · ${s.sections.length} section${s.sections.length === 1 ? '' : 's'}`;
  return `<section class="card"><h2>Saved from this material</h2>${sets.length ? `<ul class="mat-sets">${sets.map(s => `<li><span><b>${what(s)}</b><span class="meta">${ENGINE_NAME[s.engine] || 'Basic'} · ${ago(s.at).toLowerCase()}</span></span><span class="row"><button class="btn sm ghost" data-act="mat-set-open" data-id="${esc(s.id)}" aria-label="${s.kind === 'test' ? 'Retake' : 'Open'} ${what(s)}, ${ago(s.at).toLowerCase()}">${s.kind === 'test' ? 'Retake' : 'Open'}</button><button class="btn sm ghost" data-act="mat-set-del" data-id="${esc(s.id)}" aria-label="Delete ${what(s)}, ${ago(s.at).toLowerCase()}">Delete</button></span></li>`).join('')}</ul>` : '<p class="empty">Flashcards and practice tests you make are saved here. Summaries are saved when you press Save.</p>'}</section>`;
}
function summaryHTML(m) {
  const z = V.matSummary, s = z.summary;
  return `<article class="mat-summary" id="mat-summary" aria-label="Summary"><header><h2>Summary</h2><div class="row">${srcTag(z.engine)}${z.setId ? '<span class="fine">Saved</span>' : '<button class="btn sm" data-act="mat-sum-save">Save</button>'}</div></header>
  ${s.blocks.map((b, i) => `<section class="sum-block" id="sum-b${i}"><div class="sum-head"><h3>${esc(b.section)}</h3>${listenBtn('#sum-b' + i, 'this part of the summary')}</div><ul>${b.bullets.map(x => `<li class="bullet"><span>${fmt(x.text)}</span>${secBtn(m, b.section)}</li>`).join('')}</ul></section>`).join('')}
  ${s.terms.length ? `<section class="sum-terms" id="sum-terms"><div class="sum-head"><h3>Key terms</h3>${listenBtn('#sum-terms', 'the key terms')}</div><div class="tbl"><table class="terms"><thead><tr><th scope="col">Term</th><th scope="col">Meaning</th><th scope="col">Section</th></tr></thead><tbody>${s.terms.map(t => `<tr><th scope="row">${fmt(t.term)}</th><td>${fmt(t.def)}</td><td>${secBtn(m, t.section)}</td></tr>`).join('')}</tbody></table></div></section>` : ''}</article>`;
}
function askPanel(m) {
  const engine = matEngine(), h = (S.chats['mat:' + m.id] ||= [{ role: 'tutor', text: `Ask me anything about ${m.title}. I answer from the sections you’ve ticked.`, src: 'intro' }]);
  return `<div class="mat-ask"><div class="chat-head"><h2>${ICON.chat}Ask about it</h2>${srcTag(engine)}<p>${engine === 'live' ? 'Claude answers from the sections you’ve ticked and says when your notes don’t cover something.' : 'The basic engine finds and quotes the best-matching passages from the sections you’ve ticked. It doesn’t write new explanations.'}</p></div>
  <div class="msgs" id="mat-msgs" aria-live="polite">${h.map(msgHTML).join('')}</div>
  <div class="quick">${ASK_CHIPS.map(([k, l]) => `<button type="button" data-act="mat-ask" data-kind="${k}" data-q="${esc(l)}">${l}</button>`).join('')}</div>
  <form class="chat-form" id="mat-chat-form"><label class="sr" for="mat-chat-in">Ask about your notes</label><textarea id="mat-chat-in" rows="1" placeholder="Ask about ${esc(m.title)}…"></textarea>${micBtn('mat-chat-in')}<button class="btn" type="submit" aria-label="Send">${ICON.send}</button></form></div>`;
}
const CHIP_ASK = { explain: p => `Explain the section “${p[0].name}” to me.`, example: () => 'Give me an example from my notes, and explain it.', terms: () => 'What are the key terms in these sections, and what do they mean?', quiz: () => 'Quiz me on this. Ask me one question at a time and wait for my answer.' };
async function sendMatChat(text, kind) {
  const m = MAT(S.ui.matId); text = String(text || '').trim(); if (!m || !text || V.busy) return;
  const parts = matParts(m, matSel(m)), live = matEngine() === 'live' && parts.length > 0;
  if (live && kind && CHIP_ASK[kind]) text = CHIP_ASK[kind](parts);
  V.busy = true;
  const tid = 'mat:' + m.id, h = (S.chats[tid] ||= []), box = document.getElementById('mat-msgs');
  h.push({ role: 'me', text });
  if (box) {
    box.insertAdjacentHTML('beforeend', msgHTML({ role: 'me', text }) + '<div class="msg tutor" id="pending"><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>');
    box.scrollTop = box.scrollHeight;
  }
  let reply = null;
  const quiz = V.matQuiz?.matId === m.id ? V.matQuiz.item : null;
  if (kind !== 'quiz') V.matQuiz = null;
  if (!parts.length && matHasText(m)) reply = { role: 'tutor', text: 'Tick at least one section above, and I’ll answer from it.', src: 'intro' };
  else if (live && matChars(parts) > MAT_LIMITS.toClaude) reply = { role: 'tutor', text: 'These sections are too long to send to Claude in one go. Tick fewer sections and ask again.', src: 'intro' };
  else if (live) {
    try { reply = { role: 'tutor', text: await claudeAsk(m, parts, h, txt => { const b = document.querySelector('#pending .bubble'); if (b) b.innerHTML = md(txt); }), src: 'live' }; }
    catch (e) { AI.fail(e); }
  }
  if (!reply) {
    await new Promise(r => setTimeout(r, 250));
    let t;
    if (kind === 'quiz') { const q = basicQuiz(parts); V.matQuiz = q.item ? { matId: m.id, item: q.item } : null; t = q.text; }
    else if (quiz && !kind) t = basicQuizCheck(quiz, text);
    else t = basicChat(parts, text, kind);
    reply = { role: 'tutor', text: t, src: 'basic' };
  }
  h.push(reply);
  const pend = document.getElementById('pending');
  if (pend) pend.outerHTML = msgHTML(reply);
  else if (route() === 'material' && S.ui.matId === m.id) { V.busy = false; refreshMat(); }
  if (box) { box.scrollTop = box.scrollHeight; if (A11Y.autoRead) Voice.read([...box.querySelectorAll('.msg.tutor .bubble')].pop(), 'Reading the reply'); }
  if (!R().activity.some(a => a.type === 'chat' && a.topicId === tid && Date.now() - a.at < 3600000)) logActivity('chat', tid, 'Asked about this material');
  save(); V.busy = false;
}

// ════════════════════════ My Materials: results ════════════════════════
// Scores on one material. Kept apart from topic mastery, which only reads built-in topics.
function materialStats(matId) {
  const tid = 'mat:' + matId, atts = R().attempts.filter(a => a.topicId === tid), last3 = atts.slice(-3), f = R().flash[tid];
  return {
    last: atts[atts.length - 1] || null,
    avg3: last3.length ? Math.round(last3.reduce((s, a) => s + a.pct, 0) / last3.length) : null,
    known: f?.known || 0, total: f?.total || 0,
    weak: weakConcepts(tid).map(w => ({ concept: w.concept, right: w.right, n: w.n }))
  };
}
// Up to two dashboard reminders from the student's own materials, newest material first.
function materialRecs() {
  const out = [];
  for (const m of S.materials.filter(x => !x.removed).sort((a, b) => b.at - a.at)) {
    const st = materialStats(m.id), f = R().flash['mat:' + m.id];
    if (f && f.known < f.total) out.push({ kind: 'mat-cards', matId: m.id, topicId: 'mat:' + m.id, title: `Review cards still learning in ${m.title}`, why: `${f.total - f.known} of ${f.total} cards were still to learn last time.` });
    const w = st.weak[0];
    if (w) out.push({ kind: 'mat-weak', matId: m.id, topicId: 'mat:' + m.id, concept: w.concept, title: `Practise ${w.concept} in ${m.title}`, why: `${w.n - w.right} of ${w.n} answers on this section were wrong.` });
  }
  return out.slice(0, 2);
}
function matRecHTML(r) {
  const btn = r.kind === 'mat-cards' ? `<button class="btn sm" data-act="mat-rec-cards" data-id="${esc(r.matId)}">Review cards</button>` : `<button class="btn sm" data-act="mat-rec-weak" data-id="${esc(r.matId)}" data-sec="${esc(r.concept)}">Practise</button>`;
  return `<div class="rec"><span class="ico ${r.kind === 'mat-weak' ? 'coral' : ''}">${r.kind === 'mat-weak' ? ICON.flag : ICON.cards}</span><div><h3>${esc(r.title)}</h3><p>${esc(r.why)}</p><div class="row">${btn}</div></div></div>`;
}
const statLine = st => [st.last ? `Last test: <b>${st.last.score} of ${st.last.total}</b>` : '', st.avg3 != null ? `Average of last three: <b>${st.avg3}%</b>` : '', st.total ? `Cards known: <b>${st.known} of ${st.total}</b>` : ''].filter(Boolean).map(s => `<span>${s}</span>`).join('');
function weakLine(m, st, buttons) {
  if (!st.weak.length) return '';
  return `<div class="mat-weak"><span class="fine">Needs another look:</span>${st.weak.slice(0, 4).map(w => `<span class="wk"><b>${esc(w.concept)}</b> <span class="fine">${w.right}/${w.n} right</span>${buttons ? `<button class="btn sm ghost" data-act="mat-rec-weak" data-id="${esc(m.id)}" data-sec="${esc(w.concept)}">Practise</button>` : ''}</span>`).join('')}</div>`;
}
// The "Your materials" card on My progress: every material with results, removed ones included.
function materialProgressHTML() {
  const ids = new Set([...R().attempts.map(a => a.topicId), ...R().answers.map(a => a.topicId), ...Object.keys(R().flash)].filter(id => matIdOf(id)).map(matIdOf));
  const rows = S.materials.filter(m => ids.has(m.id)).sort((a, b) => (a.removed ? 1 : 0) - (b.removed ? 1 : 0) || b.at - a.at);
  return `<article class="card" style="margin-top:20px"><h2 style="margin-bottom:6px">Your materials</h2><p class="fine" style="margin:0 0 12px">Scores on your own notes. They’re kept apart from topic mastery.</p>${rows.length ? `<ul class="mat-prog-list">${rows.map(m => { const st = materialStats(m.id); return `<li class="mat-prog"><div class="top"><b>${esc(m.title)}</b>${m.removed ? '<span class="tag warn">Removed material</span>' : `<button class="btn sm ghost" data-act="mat-open" data-id="${esc(m.id)}">Open</button>`}</div><div class="mat-stats">${statLine(st) || '<span class="fine">No finished tests yet.</span>'}</div>${weakLine(m, st, !m.removed)}</li>`; }).join('')}</ul>` : '<p class="empty">Make a practice test or flashcards from your notes in My Materials to see results here.</p>'}</article>`;
}
function openMatCards(matId) {
  const s = S.matSets.filter(x => x.matId === matId && x.kind === 'cards').sort((a, b) => b.at - a.at)[0];
  if (s) openSet(s.id); else { S.ui.matId = matId; V.matTool = 'cards'; V.matToolFor = matId; save(); go('material'); }
}

// ── Actions ──
const MAT_ACT = {
  'mat-add': () => { V.matAdding = !V.matAdding; if (V.matAdding) V.matAddFocus = true; if (route() !== 'materials') go('materials'); else render(); },
  'mat-open': el => { S.ui.matId = el.dataset.id; save(); go('material'); },
  'mat-remove': el => {
    const m = MAT_ANY(el.dataset.id); if (!m) return;
    modal({
      title: `Remove ${m.title}?`, body: 'Keep my results removes the notes, the sets made from them and your chats about them, but keeps your scores in My progress. Remove everything also deletes those scores and mistakes.',
      actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Keep my results', run: () => { removeMaterial(m.id, true); afterRemove(); } }, { label: 'Remove everything', cls: 'warn', run: () => { removeMaterial(m.id, false); afterRemove(); } }]
    });
  },
  'sec-merge': el => { const d = V.matDraft, i = +el.dataset.i; d.sections[i].end = d.sections[i + 1].end; d.sections.splice(i + 1, 1); d.edited = true; refreshSecPreview(); },
  'sec-del': el => { const d = V.matDraft; d.sections.splice(+el.dataset.i, 1); d.edited = true; refreshSecPreview(); },
  'sec-detect': () => detectSections(true),
  'mat-tool': el => { const t = el.dataset.tool, cur = matToolOf(MAT(S.ui.matId) || {}); V.matTool = cur === t ? null : t; V.matToolFor = S.ui.matId; V.matNote = null; refreshMat(`[data-act=mat-tool][data-tool=${t}]`); },
  'mat-tool-go': el => { V.matTool = el.dataset.tool; V.matToolFor = S.ui.matId; go('material'); },
  'mat-create': () => runTool(V.matToolFor === S.ui.matId ? V.matTool : null),
  'mat-basic': () => runTool(V.matToolFor === S.ui.matId ? V.matTool : null, 'basic'),
  'mat-stop': () => V.matBusy?.ctl.abort(),
  'mat-set-open': el => openSet(el.dataset.id),
  'mat-set-del': el => {
    const s = S.matSets.find(x => x.id === el.dataset.id); if (!s) return;
    modal({ title: 'Delete this set?', body: 'The set is deleted. Your scores from it stay in My progress.', actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Delete', cls: 'warn', run: () => { S.matSets = S.matSets.filter(x => x.id !== s.id); if (V.matSummary?.setId === s.id) V.matSummary = null; save(); refreshMat(); toast('Set deleted.'); } }] });
  },
  'mat-sum-save': () => {
    const z = V.matSummary; if (!z || z.setId) return;
    const set = { id: 'set-' + uid(), matId: z.matId, kind: 'summary', engine: z.engine, at: Date.now(), sections: z.sections, items: [], summary: z.summary, note: '' };
    S.matSets.push(set); z.setId = set.id; save(); refreshMat(); toast('Summary saved.');
  },
  'mat-sec-only': el => { (V.matSel ||= {})[S.ui.matId] = [el.dataset.sec]; refreshMat('.sec-pick input[data-sec="' + CSS.escape(el.dataset.sec) + '"]'); document.querySelector('.sec-pick')?.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' }); },
  'mat-ask': el => sendMatChat(el.dataset.q, el.dataset.kind),
  'mat-rename': () => { V.matRenaming = S.ui.matId; refreshMat('#mat-rename-in'); document.getElementById('mat-rename-in')?.select(); },
  'mat-rename-cancel': () => { V.matRenaming = null; refreshMat('[data-act=mat-rename]'); },
  // From a material test's results: the material page with one section ticked, or the newest flashcards.
  'mat-read-sec': el => { const t = TT(S.ui.topicId); if (!t?.material) return; const m = MAT(t.matId), id = secId(m, el.dataset.sec); S.ui.matId = m.id; if (id) (V.matSel ||= {})[m.id] = [id]; V.matTool = null; go('material'); },
  'mat-review-cards': () => { const t = TT(S.ui.topicId); if (t?.material) openMatCards(t.matId); },
  'mat-rec-cards': el => { if (MAT(el.dataset.id)) openMatCards(el.dataset.id); },
  'mat-rec-weak': el => {
    const m = MAT(el.dataset.id); if (!m) return;
    const id = secId(m, el.dataset.sec); if (id) (V.matSel ||= {})[m.id] = [id];
    S.ui.matId = m.id; V.matTool = 'test'; V.matToolFor = m.id; V.matNote = null;
    const o = matOpts(m); o.test.lean = true;
    save(); go('material');
  }
};
function renameMaterial(f) {
  const m = MAT(S.ui.matId), title = f.querySelector('#mat-rename-in').value.replace(/\s+/g, ' ').trim();
  if (!m) return;
  if (!title) { toast('Give the material a title.'); return; }
  m.title = title.slice(0, 80); V.matRenaming = null;
  const first = S.chats['mat:' + m.id]?.[0];
  if (first?.src === 'intro' && first.text.startsWith('Ask me anything about ')) first.text = `Ask me anything about ${m.title}. I answer from the sections you’ve ticked.`;
  save(); render(); toast('Renamed.');
}
function afterRemove() { toast('Material removed.'); if (route() === 'materials') render(); else go('materials'); }
