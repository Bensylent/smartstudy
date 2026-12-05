'use strict';
// ════════════════════════ Data ════════════════════════
const KB = JSON.parse(document.getElementById('kb-data').textContent);
const SAMPLE = JSON.parse(document.getElementById('sample-data').textContent);
const SUBJECTS = KB.subjects, TOPICS = KB.topics;
const TOPIC_BY_ID = Object.fromEntries(TOPICS.map(t => [t.id, t]));
const T = id => TOPIC_BY_ID[id];
// T is the knowledge base only. TT also resolves a My Materials topic ("mat:<id>") for the study screens.
const TT = id => T(id) || matTopic(id);
const SUBJ = id => SUBJECTS.find(s => s.id === id);
const main = document.getElementById('main');

const STYLES = [
  { id: 'simple', name: 'Simple explanations', hint: 'Short, plain-language overviews' },
  { id: 'steps', name: 'Step-by-step', hint: 'Ideas broken into ordered steps' },
  { id: 'analogy', name: 'Real-world examples', hint: 'Analogies from everyday life' },
  { id: 'visual', name: 'Visual and structured', hint: 'Concept maps, tables and layouts' }
];
const PERSONAS = [
  { id: 'friendly', name: 'Friendly and encouraging', hint: 'Warm, upbeat feedback' },
  { id: 'calm', name: 'Calm and patient', hint: 'Unhurried, gentle pace' },
  { id: 'direct', name: 'Direct and concise', hint: 'Straight to the point' }
];
const PACES = [
  { id: 'slow', name: 'Slow and thorough' },
  { id: 'balanced', name: 'Balanced' },
  { id: 'fast', name: 'Fast-paced' }
];
const nameOf = (list, id) => (list.find(x => x.id === id) || list[0]).name;
const VOICE = {
  friendly: {
    hi: t => `Let’s dig into ${t}. We’ll build it up piece by piece, and you’ve got this.`,
    right: ['Nice work, that’s exactly it.', 'Yes! You nailed that one.', 'Great thinking.'],
    wrong: ['Not quite, but this is a really common mix-up.', 'Close! Let’s look at why.', 'Good try. Here’s the key idea.'],
    done: p => p >= 80 ? 'Brilliant work. You really understand this topic.' : p >= 60 ? 'Solid effort. A little review and you’ll have it.' : 'Every mistake here is something we now know to work on together.'
  },
  calm: {
    hi: t => `Let’s take ${t} one idea at a time. There’s no rush.`,
    right: ['That’s correct. Notice why it works.', 'Correct. Well reasoned.', 'That’s right.'],
    wrong: ['Not this time. Let’s go through it slowly.', 'That’s not it. Let’s look at it together.', 'Not quite. Here’s what’s happening.'],
    done: p => p >= 80 ? 'You handled these well.' : p >= 60 ? 'Good progress. Let’s steady the parts that wobbled.' : 'That’s okay. We’ll revisit these ideas step by step.'
  },
  direct: {
    hi: t => `${t}: here’s what you need to know.`,
    right: ['Correct.', 'Right.', 'Correct, moving on.'],
    wrong: ['Incorrect. Here’s the fix.', 'Not right. Key point below.', 'Incorrect.'],
    done: p => p >= 80 ? 'Strong result.' : p >= 60 ? 'Decent. Review the flagged concepts.' : 'Weak spots found. Review them before retrying.'
  }
};

// ════════════════════════ Helpers ════════════════════════
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
function md(text) {
  let html = '', list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of String(text || '').split('\n')) {
    const l = raw.trim(); let m;
    if (!l) { close(); continue; }
    if ((m = l.match(/^[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${fmt(m[1])}</li>`; }
    else if ((m = l.match(/^\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${fmt(m[1])}</li>`; }
    else { close(); html += `<p>${fmt(l.replace(/^#+\s*/, ''))}</p>`; }
  }
  close(); return html;
}
const listJoin = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const firstSentence = s => (String(s).match(/^.*?[.!?](\s|$)/) || [s])[0].trim();
const shortTitle = t => t.title.split(':')[0];
const uid = () => Math.random().toString(36).slice(2, 10);
function ago(ts) {
  const ms = Date.now() - ts, d = Math.floor(ms / 86400000);
  if (d < 1) { const h = Math.floor(ms / 3600000); return h < 1 ? 'Just now' : h === 1 ? '1 hour ago' : `${h} hours ago`; }
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}
function answerText(q) {
  if (q.type === 'mcq') return q.key ?? q.o[q.a];
  if (q.type === 'num') return `${String(q.a).replace('-', '−')}${q.unit ? ' ' + q.unit : ''}`;
  return q.a;
}
function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
function toast(msg) {
  const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3200);
}
function modal({ title, body, actions }) {
  const m = document.getElementById('modal');
  m.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mtitle"><div class="card"><h2 id="mtitle">${esc(title)}</h2><p class="muted">${esc(body)}</p><div class="row end" style="margin-top:18px">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-m="${i}">${esc(a.label)}</button>`).join('')}</div></div></div>`;
  m.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { m.innerHTML = ''; actions[+b.dataset.m].run?.(); }));
  m.querySelector('[data-m]')?.focus();
}

// ════════════════════════ Icons ════════════════════════
const ic = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  home: ic('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  learn: ic('<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/>'),
  chart: ic('<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>'),
  sliders: ic('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
  cards: ic('<rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 3.5h12a2 2 0 0 1 2 2V16"/>'),
  quiz: ic('<path d="M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 13 2 2 4-4"/>'),
  check: ic('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  x: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
  send: ic('<path d="M4 12 20 4l-6 16-3-7z"/>'),
  bulb: ic('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.2 1 2.1h5c0-.9.4-1.7 1-2.1A6 6 0 0 0 12 3z"/>'),
  layers: ic('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
  pencil: ic('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  target: ic('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>'),
  chat: ic('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  memory: ic('<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/>'),
  spark: ic('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
  upload: ic('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'),
  doc: ic('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'),
  globe: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'),
  arrow: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  back: ic('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  flag: ic('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  star: ic('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
  math: ic('<path d="M4 4v16h16"/><path d="M7 6c2.2 11 8.8 11 11 0"/>'),
  physics: ic('<circle cx="12" cy="12" r="1.7"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(-60 12 12)"/>'),
  chemistry: ic('<path d="M9 3h6M10 3v6.5L4.6 18.6A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.4L14 9.5V3"/><path d="M7.2 15h9.6"/>'),
  biology: ic('<path d="M5 19C5 10 10 5 20 4c0 10-5 15-15 15z"/><path d="M5 19l8-8"/>'),
  cs: ic('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>'),
  speaker: ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
  stop: ic('<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>')
};
const ring = (value, size = 96, label = '') => {
  const r = size / 2 - 7, c = 2 * Math.PI * r, v = value == null ? 0 : value;
  return `<span class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${esc(label || (value == null ? 'No score yet' : v + '%'))}"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle class="trk" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="8"/><circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v / 100)}"/></svg><b style="font-size:${Math.round(size / 4.4)}px">${value == null ? '–' : v + '%'}</b></span>`;
};
const srcTag = k => ({
  kb: `<span class="tag kb">${ICON.learn}SmartStudy Knowledge Base</span>`,
  mat: `<span class="tag mat">${ICON.doc}Your Uploaded Material</span>`,
  live: `<span class="tag live">${ICON.spark}Generated live by Claude</span>`,
  demo: `<span class="tag demo">Demo mode</span>`,
  basic: `<span class="tag basic">${ICON.doc}Basic · made without AI</span>`,
  sample: `<span class="tag sample">${ICON.spark}Sample · made in advance by Claude</span>`
}[k] || '');

// ════════════════════════ State & persistence ════════════════════════
const LS_KEY = 'smartstudy.v1';
const memStore = {};
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return memStore[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { memStore[k] = v; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } delete memStore[k]; }
};
function blankState() {
  return { v: 1, updatedAt: 0, profile: null, record: { attempts: [], answers: [], mistakes: [], flash: {}, activity: [] }, materials: [], matSets: [], chats: {}, ui: { topicId: null }, settings: { live: true } };
}
function sampleState() {
  const s = blankState(), day = 86400000, now = Date.now();
  s.profile = { ...SAMPLE.profile };
  for (const at of SAMPLE.attempts) {
    const t = T(at.topicId), when = now - at.daysAgo * day; let score = 0; const wrong = [];
    for (const [qi, ok, given] of at.answers) {
      const q = t.qs[qi];
      s.record.answers.push({ topicId: t.id, concept: q.c, correct: ok, at: when, src: 'assess' });
      if (ok) score++; else { wrong.push(q.c); s.record.mistakes.push({ topicId: t.id, concept: q.c, q: q.q, given, correct: answerText(q), mis: q.mis || '', at: when }); }
    }
    const n = at.answers.length;
    s.record.attempts.push({ topicId: t.id, at: when, score, total: n, pct: pct(score, n), weak: [...new Set(wrong)], sample: true });
    s.record.activity.push({ type: 'assess', topicId: t.id, at: when, detail: `Practice assessment: ${score}/${n} correct` });
  }
  for (const f of SAMPLE.flash) {
    const when = now - f.daysAgo * day;
    s.record.flash[f.topicId] = { known: f.known, total: f.total, at: when };
    s.record.activity.push({ type: 'flash', topicId: f.topicId, at: when, detail: `Flashcards: ${f.known} of ${f.total} known` });
  }
  sampleMaterial(s, now, day);
  s.record.activity.sort((a, b) => a.at - b.at);
  s.updatedAt = now;
  return s;
}
// Older versions saved notes without sections. They get them at once, so the first screen can draw them
// before MatStore.migrate() moves the text to this device's store.
function normMaterials(s) {
  for (const m of s.materials || []) if (!Array.isArray(m.sections)) { const t = typeof m.text === 'string' ? m.text : ''; m.sections = splitSections(t); m.chars = t.length; m.source ||= 'paste'; }
  return s;
}
function load() {
  try { const s = JSON.parse(ls.get(LS_KEY)); if (s && s.v === 1) return normMaterials(Object.assign(blankState(), s)); } catch (e) { }
  return blankState();
}
let S = load();
function trim() {
  const r = S.record;
  r.answers = r.answers.slice(-600); r.mistakes = r.mistakes.slice(-200); r.attempts = r.attempts.slice(-80); r.activity = r.activity.slice(-120);
  for (const k of Object.keys(S.chats)) S.chats[k] = S.chats[k].slice(-30);
  S.matSets = (S.matSets || []).sort((a, b) => a.at - b.at).slice(-40);
}
function save() { trim(); S.updatedAt = Date.now(); ls.set(LS_KEY, JSON.stringify(S)); Cloud.queue(); }

// Optional account sync: the same record follows the student across devices when the page is opened on claude.ai.
const Cloud = {
  ref: null, timer: null, writing: false, pending: false,
  async init() {
    try {
      if (!window.claude?.use) return;
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      if (!db || !user) return;
      const id = await user.id(); if (!id) return;
      this.ref = db.doc('data/users/' + id + '/smartstudy');
      const snap = await Promise.race([this.ref.get(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
      const d = snap?.exists ? snap.data() : null;
      let remote = null; try { remote = d && typeof d.json === 'string' ? JSON.parse(d.json) : null; } catch (e) { }
      if (remote && remote.v === 1 && (remote.updatedAt || 0) > (S.updatedAt || 0)) {
        S = normMaterials(Object.assign(blankState(), remote)); ls.set(LS_KEY, JSON.stringify(S)); render(); toast('Picked up your saved progress');
        MatStore.migrate().then(n => { MatStore.prune(); if (n) softRender(); });
      } else if (S.profile && (S.updatedAt || 0) > (remote?.updatedAt || 0)) this.queue();
    } catch (e) { this.ref = null; }
  },
  queue() { if (!this.ref) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 1500); },
  async flush() {
    if (!this.ref) return;
    if (this.writing) { this.pending = true; return; }
    this.writing = true;
    try { await this.ref.set({ json: JSON.stringify(S), updatedAt: S.updatedAt }); }
    catch (e) { if (['invalid_argument', 'revoked', 'not_granted', 'capability_disabled', 'quota_exceeded'].includes(e?.code)) this.ref = null; }
    this.writing = false;
    if (this.pending) { this.pending = false; this.flush(); }
  }
};

// ════════════════════════ Tutor service ════════════════════════
// One interface, two engines. The demo engine works offline from the knowledge base;
// the live engine asks Claude through the page's `sample` capability. Swap in any provider here.
const AI = {
  sample: null, available: false, blocked: false,
  async init() {
    try { if (!window.claude?.use) return; const s = await claude.use('sample'); if (s) { this.sample = s; this.available = true; renderEngine(); } } catch (e) { }
  },
  live() { return this.available && !this.blocked && S.settings.live !== false; },
  // opts.signal (an AbortSignal) lets a Stop button cancel a request.
  async text(prompt, tier = 'default', opts = {}) { const r = await this.sample(prompt, { cache: false, modelTier: tier, signal: opts.signal }); return r.text; },
  async chat(messages, onText, opts = {}) { const r = await this.sample(messages, { cache: false, signal: opts.signal, onText: ({ text }) => onText?.(text) }); return r.text; },
  async json(prompt, tier = 'default', opts = {}) {
    let v = null;
    if (typeof this.sample.json === 'function') {
      try { v = await this.sample.json(prompt, { modelTier: tier, signal: opts.signal }); } catch (e) { if (e?.code || opts.signal?.aborted) throw e; }
    }
    if (v == null || typeof v === 'string') {
      const r = v ?? (await this.sample(prompt + '\n\nReturn ONLY the JSON object, no commentary and no code fences.', { modelTier: tier, cache: false, signal: opts.signal })).text;
      v = parseLooseJSON(r);
    } else if (v && typeof v === 'object' && typeof v.text === 'string' && !Array.isArray(v)) {
      const p = parseLooseJSON(v.text); if (p) v = p;
    }
    return v;
  },
  fail(e) {
    if (e?.code === 'not_granted') { this.blocked = true; renderEngine(); toast('Live AI isn’t available here, so SmartStudy switched to demo mode.'); }
    else if (e?.code === 'rate_limited') toast('The live tutor is busy right now. Using demo mode for this one.');
    else toast('The live tutor didn’t respond. Using demo mode for this one.');
  }
};
function parseLooseJSON(t) {
  if (!t) return null;
  const s = String(t).replace(/```(?:json)?/g, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}

// ════════════════════════ Learning record & analytics ════════════════════════
const R = () => S.record;
function topicMastery(id) {
  const atts = R().attempts.filter(a => a.topicId === id).slice(-3);
  return atts.length ? Math.round(atts.reduce((s, a) => s + a.pct, 0) / atts.length) : null;
}
function studiedTopics() {
  const ids = new Set(R().activity.map(a => a.topicId));
  return TOPICS.filter(t => ids.has(t.id));
}
function assessedTopics() { const ids = new Set(R().attempts.map(a => a.topicId)); return TOPICS.filter(t => ids.has(t.id)); }
function conceptStats() {
  const m = {};
  for (const a of R().answers) {
    const k = a.topicId + '|' + a.concept;
    const c = (m[k] ||= { topicId: a.topicId, concept: a.concept, right: 0, wrong: 0, last: 0 });
    a.correct ? c.right++ : c.wrong++; c.last = Math.max(c.last, a.at);
  }
  return Object.values(m).map(c => ({ ...c, n: c.right + c.wrong, acc: c.right / (c.right + c.wrong) }));
}
function weakConcepts(topicId) {
  return conceptStats().filter(c => c.wrong > 0 && c.acc < 0.67 && (topicId ? c.topicId === topicId : T(c.topicId)))
    .sort((a, b) => b.wrong - a.wrong || a.acc - b.acc || b.last - a.last);
}
function strongConcepts() { return conceptStats().filter(c => c.right >= 2 && c.acc >= 0.8 && T(c.topicId)).sort((a, b) => b.right - a.right); }
function lastMistake(topicId, concept) { return [...R().mistakes].reverse().find(m => m.topicId === topicId && m.concept === concept); }
function commonMistakes() {
  const m = {};
  for (const x of R().mistakes) { if (!T(x.topicId)) continue; const k = x.topicId + '|' + x.concept; (m[k] ||= { topicId: x.topicId, concept: x.concept, count: 0, last: x }); m[k].count++; if (x.at >= m[k].last.at) m[k].last = x; }
  return Object.values(m).sort((a, b) => b.count - a.count || b.last.at - a.last.at);
}
function overall() {
  const ts = assessedTopics(); if (!ts.length) return null;
  return Math.round(ts.reduce((s, t) => s + topicMastery(t.id), 0) / ts.length);
}
function subjectStats(sid) {
  const ts = assessedTopics().filter(t => t.subject === sid);
  return { n: ts.length, avg: ts.length ? Math.round(ts.reduce((s, t) => s + topicMastery(t.id), 0) / ts.length) : null };
}
function nextNewTopic(preferSubject) {
  const p = S.profile, done = new Set(studiedTopics().map(t => t.id));
  const subs = [...new Set([preferSubject, ...(p.subjects?.length ? p.subjects : []), ...SUBJECTS.map(s => s.id)].filter(Boolean))];
  for (const sid of subs) { const t = TOPICS.find(t => t.subject === sid && t.grade === p.grade && !done.has(t.id)); if (t) return t; }
  return TOPICS.find(t => !done.has(t.id)) || null;
}
function recommendations() {
  const recs = [], seen = new Set();
  for (const w of weakConcepts().slice(0, 2)) {
    recs.push({ kind: 'review', topicId: w.topicId, concept: w.concept, title: `Review ${w.concept}`, why: `${w.wrong} incorrect answer${w.wrong > 1 ? 's' : ''} in ${shortTitle(T(w.topicId))}. The lesson will flag this section for you.` });
    seen.add(w.topicId);
  }
  for (const t of assessedTopics()) {
    const m = topicMastery(t.id);
    if (m < 75 && !seen.has(t.id)) { recs.push({ kind: 'practice', topicId: t.id, title: `Practise ${shortTitle(t)}`, why: `Mastery is ${m}%. Another practice set will push it up.` }); seen.add(t.id); }
  }
  const nt = nextNewTopic();
  if (nt) recs.push({ kind: 'new', topicId: nt.id, title: `Start ${shortTitle(nt)}`, why: `New ${SUBJ(nt.subject).name} topic for Grade ${nt.grade}.` });
  return recs;
}
function logActivity(type, topicId, detail) {
  const a = R().activity, last = a[a.length - 1];
  if (type === 'lesson' && last && last.type === 'lesson' && last.topicId === topicId && Date.now() - last.at < 30 * 60000) return;
  a.push({ type, topicId, at: Date.now(), detail });
}
// Hints are logged next to the answer but never change whether it counts as correct,
// so mastery, weak spots and recommendations are the same with or without supports.
function recordAnswer(t, q, correct, given, src, hints = 0) {
  R().answers.push({ topicId: t.id, concept: q.c, correct, at: Date.now(), src, ...(hints ? { hints } : {}) });
  if (!correct) R().mistakes.push({ topicId: t.id, concept: q.c, q: q.q, given: String(given).slice(0, 200), correct: answerText(q), mis: q.mis || '', at: Date.now(), src });
  save();
}

// ════════════════════════ Study materials ════════════════════════
const STOP = new Set('the and for with that this from what when which into your their have has are was were will can its also than then them they how why about each more most only over such some these those other there where while would could should after before being between both does done doing down during here just like make many much must none onto ours same very what whom'.split(' '));
function topicWords(t) {
  const raw = [t.title, ...t.sections.map(s => s.c), ...t.terms.map(x => x[0])].join(' ');
  return [...new Set(norm(raw).split(/[^a-z0-9²³₀-₉']+/).filter(w => w.length > 3 && !STOP.has(w)))];
}
// Built-in lessons use notes tagged with their subject or "Any subject", never "Other" or removed ones.
function materialsFor(t) { return S.materials.filter(m => !m.removed && m.subject !== 'other' && (m.subject === t.subject || m.subject === 'any')); }
// Lessons scan the first part of each material only, and cache its passages.
const lessonChunks = new Map();
function materialChunks(m) {
  const text = (MatStore.text(m.id) || '').slice(0, MAT_LIMITS.lessonScan), c = lessonChunks.get(m.id);
  if (c && c.len === text.length) return c.chunks;
  const out = chunks(text); lessonChunks.set(m.id, { len: text.length, chunks: out }); return out;
}
function chunks(text) {
  const paras = String(text).split(/\n\s*\n|(?<=[.!?])\s{2,}/).map(p => p.replace(/\s+/g, ' ').trim()).filter(p => p.length > 40);
  const out = [];
  for (const p of paras) { if (p.length <= 520) out.push(p); else { const ss = p.match(/[^.!?]+[.!?]+/g) || [p]; let buf = ''; for (const s of ss) { if ((buf + s).length > 480 && buf) { out.push(buf.trim()); buf = ''; } buf += s; } if (buf.trim()) out.push(buf.trim()); } }
  return out;
}
function relevantExcerpts(t, n = 2, words) {
  const kw = words || topicWords(t), res = [];
  for (const m of materialsFor(t)) for (const c of materialChunks(m)) {
    const lc = norm(c); const score = kw.reduce((s, w) => s + (lc.includes(w) ? 1 : 0), 0);
    if (score > 0) res.push({ text: c, score, title: m.title });
  }
  return res.sort((a, b) => b.score - a.score).slice(0, n);
}
function materialCards(t) {
  const kw = topicWords(t), cards = [];
  for (const m of materialsFor(t)) {
    const lines = (MatStore.text(m.id) || '').slice(0, MAT_LIMITS.lessonScan).split(/\n|(?<=[.!?])\s+/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    for (const l of lines) {
      let f, b, mm;
      if ((mm = l.match(/^[-•*\d.)\s]*([A-Za-z][^:]{2,48}):\s+(.{8,220})$/))) { f = mm[1].trim(); b = mm[2].trim(); }
      else if ((mm = l.match(/^(?:an?\s+|the\s+)?([A-Za-z][\w\s'’()-]{2,48}?)\s+(is|are|means|refers to)\s+(.{8,220}?)\.?$/i))) { f = `What ${/are/i.test(mm[2]) ? 'are' : 'is'} ${mm[1].trim()}?`; b = l; }
      if (!f) continue;
      const score = kw.reduce((s, w) => s + (norm(l).includes(w) ? 1 : 0), 0);
      if (score > 0) cards.push({ f, b, c: null, src: 'mat', score });
    }
  }
  return cards.sort((a, b) => b.score - a.score).slice(0, 4);
}
