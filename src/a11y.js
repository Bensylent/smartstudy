// ════════════════════════ Accessibility ════════════════════════
// Supports are chosen by need ("bigger text", "one step at a time"), never by diagnosis, and are
// stored only on this device. Using a support never changes a score, mastery or recommendation.
const A11Y_KEY = 'smartstudy.a11y.v1';
const A11Y_DEFAULT = { size: 1, wide: false, font: 'standard', tint: 'none', ruler: false, still: false, rate: 1, autoRead: false, focus: false, plain: false };
let A11Y = (() => { try { return { ...A11Y_DEFAULT, ...JSON.parse(ls.get(A11Y_KEY) || '{}') }; } catch (e) { return { ...A11Y_DEFAULT }; } })();
const SIZES = [[1, 'Standard'], [1.15, 'Large'], [1.3, 'Larger'], [1.5, 'Largest']];
const FONTS = [['standard', 'Standard', 'The default SmartStudy font'], ['atkinson', 'Atkinson Hyperlegible', 'Made so similar letters are easy to tell apart'], ['lexend', 'Lexend', 'Wide, evenly spaced letters']];
const TINTS = [['none', 'None'], ['cream', 'Cream'], ['blue', 'Soft blue'], ['green', 'Soft green']];
const RATES = [[0.8, 'Slower'], [1, 'Normal'], [1.2, 'Faster']];
const TOGGLES = [
  ['wide', 'More space between letters and lines', 'Wider letter, word and line spacing'],
  ['focus', 'One step at a time', 'Lessons show one section at a time, with a step checklist'],
  ['plain', 'Simpler wording', 'Lessons open with the simpler version, and the tutor uses short sentences'],
  ['autoRead', 'Read tutor replies aloud', 'The tutor’s answers are spoken automatically'],
  ['ruler', 'Reading ruler', 'A band follows your pointer and dims the rest of the screen'],
  ['still', 'Calmer screen', 'Turns off animations and moving effects']
];
const FONT_URL = { atkinson: 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap', lexend: 'https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600&display=swap' };
const isStill = () => A11Y.still || matchMedia('(prefers-reduced-motion: reduce)').matches;
const supportNames = () => TOGGLES.filter(([k]) => A11Y[k] && ['focus', 'plain', 'autoRead'].includes(k)).map(([, l]) => l);

function applyA11y() {
  const r = document.documentElement;
  r.style.setProperty('--ts', A11Y.size);
  r.dataset.font = A11Y.font; r.dataset.tint = A11Y.tint;
  r.classList.toggle('a11y-wide', !!A11Y.wide); r.classList.toggle('a11y-still', !!A11Y.still);
  if (FONT_URL[A11Y.font] && !document.querySelector(`link[data-font="${A11Y.font}"]`)) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT_URL[A11Y.font]; l.dataset.font = A11Y.font; document.head.appendChild(l);
  }
  Ruler.set(!!A11Y.ruler);
}
function setA11y(k, v) {
  A11Y[k] = v; ls.set(A11Y_KEY, JSON.stringify(A11Y)); applyA11y();
  if (['focus', 'plain'].includes(k) && S.profile) softRender();
  document.querySelectorAll('[data-a11y]').forEach(el => {
    const key = el.dataset.a11y;
    if (key === 'big') el.checked = A11Y.size > 1;
    else if (el.type === 'checkbox') el.checked = !!A11Y[key];
    else el.checked = String(A11Y[key]) === el.value;
  });
}
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset?.a11y; if (!k) return;
  if (k === 'big') return setA11y('size', el.checked ? 1.3 : 1);
  setA11y(k, el.type === 'checkbox' ? el.checked : (k === 'size' || k === 'rate') ? +el.value : el.value);
});

function a11yControls(p) {
  const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<label><input type="radio" name="${p}-${key}" data-a11y="${key}" value="${v}" ${String(A11Y[key]) === String(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
  return `<div class="a11y-ctrls">
  <fieldset class="field"><legend>Text size</legend>${seg('size', SIZES)}</fieldset>
  <fieldset class="field"><legend>Font</legend><div class="opt-grid">${FONTS.map(([v, l, h]) => `<label class="rcard"><input type="radio" name="${p}-font" data-a11y="font" value="${v}" ${A11Y.font === v ? 'checked' : ''}><span><b class="fp-${v}">${l}</b><small>${h}</small></span></label>`).join('')}</div><p class="fine" style="margin-top:8px">Choose whichever feels most comfortable. Research hasn’t found one font that works best for everyone; size and spacing usually matter more.</p></fieldset>
  <fieldset class="field"><legend>Background tint</legend><div class="swatches">${TINTS.map(([v, l]) => `<label class="swatch"><input type="radio" name="${p}-tint" data-a11y="tint" value="${v}" ${A11Y.tint === v ? 'checked' : ''}><span class="chip-sw sw-${v}" aria-hidden="true"></span><b>${l}</b></label>`).join('')}</div></fieldset>
  <fieldset class="field"><legend>Supports</legend><div class="toggles">${TOGGLES.map(([k, l, h]) => `<label class="switch"><input type="checkbox" data-a11y="${k}" ${A11Y[k] ? 'checked' : ''}><span><b>${l}</b><br><span class="fine">${h}</span></span></label>`).join('')}</div></fieldset>
  <fieldset class="field"><legend>Reading-aloud speed</legend>${seg('rate', RATES)}</fieldset>
  <p class="fine">Saved on this device only. Using a support never changes your scores or mastery.</p></div>`;
}
function supportsFields() {
  const items = [['big', 'Bigger text'], ...TOGGLES.map(([k, l]) => [k, l])];
  return `<fieldset class="field"><legend>What would help you learn? <span class="opt">(optional)</span></legend>
  <p class="fine" style="margin:0 0 10px">Pick anything that would make studying easier. You can change these any time from the Aa button. SmartStudy never asks about diagnoses and doesn’t store any.</p>
  <div class="chipset">${items.map(([k, l]) => `<label class="chk"><input type="checkbox" data-a11y="${k}" ${(k === 'big' ? A11Y.size > 1 : A11Y[k]) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
}
function openA11yPanel() {
  const p = document.getElementById('a11y-panel'), s = document.getElementById('scrim');
  p.innerHTML = `<div class="drawer-head"><h2 id="a11y-title">Reading and accessibility</h2><button class="btn sm ghost" data-act="a11y-close" aria-label="Close settings">${ICON.x}</button></div><p class="fine" style="margin:-4px 0 16px">Changes apply straight away.</p>${a11yControls('pn')}`;
  p.hidden = false; s.hidden = false;
  document.getElementById('a11y-btn').setAttribute('aria-expanded', 'true');
  p.querySelector('input')?.focus();
}
function closeA11yPanel() {
  const p = document.getElementById('a11y-panel'); if (p.hidden) return;
  p.hidden = true; document.getElementById('scrim').hidden = true;
  const b = document.getElementById('a11y-btn'); b.setAttribute('aria-expanded', 'false'); b.focus();
}

// ── reading ruler
const Ruler = {
  on: false,
  el() { return document.getElementById('ruler'); },
  set(on) { this.on = on; const el = this.el(); if (el) el.hidden = !on; },
  move(y) { const el = this.el(); if (this.on && el) el.style.transform = `translateY(${Math.round(y - el.offsetHeight / 2)}px)`; }
};
document.addEventListener('pointermove', e => Ruler.move(e.clientY), { passive: true });
document.addEventListener('pointerdown', e => Ruler.move(e.clientY), { passive: true });
document.addEventListener('focusin', e => { if (Ruler.on && e.target.getBoundingClientRect) { const r = e.target.getBoundingClientRect(); Ruler.move(r.top + Math.min(r.height, 60) / 2); } });

// ── read-aloud: Claude's voice on claude.ai, the browser's built-in voice elsewhere
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': 'minus ', 'ⁿ': 'n' };
const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
function say(s) {
  return String(s)
    .replace(/kg·m\/s/g, ' kilogram metres per second').replace(/m\/s²/g, ' metres per second squared').replace(/m\/s/g, ' metres per second')
    .replace(/km\/h/g, ' kilometres per hour').replace(/g\/mol/g, ' grams per mole').replace(/mol\/L/g, ' moles per litre').replace(/J\/C/g, ' joules per coulomb').replace(/°C/g, ' degrees Celsius')
    .replace(/(\d)\s*Ω/g, '$1 ohms').replace(/Ω/g, 'ohms')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ]+/g, m => m === '²' ? ' squared' : m === '³' ? ' cubed' : ' to the power ' + [...m].map(c => SUP[c]).join(''))
    .replace(/[₀-₉]/g, c => ' ' + SUB[c])
    .replace(/(\d)\s*[–-]\s*(\d)/g, '$1 to $2').replace(/−/g, ' minus ').replace(/[–—]/g, ', ')
    .replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/→/g, ' to ').replace(/≥/g, ' at least ').replace(/≤/g, ' at most ').replace(/±/g, ' plus or minus ').replace(/Δ/g, 'change in ').replace(/·/g, ' ')
    .replace(/[✓•]/g, '').replace(/\s*\n+\s*/g, '. ').replace(/\s{2,}/g, ' ').trim();
}
const READ_SEL = 'h1,h2,h3,p,li,dt,dd,blockquote,th,td,.fq,.fa,.opt-btn,pre,.verdict';
function blocksOf(root) {
  const els = [...root.querySelectorAll(READ_SEL)].filter(el => !el.querySelector(READ_SEL) && el.offsetParent !== null && !el.closest('.no-read') && el.innerText.trim());
  if (!els.length && root.innerText.trim()) els.push(root);
  return els.map(el => ({ el, text: say(el.innerText) }));
}
const Voice = {
  tts: null, mic: null, tok: 0, blocks: [],
  async init() {
    try {
      if (!window.claude?.use) return;
      const [t, d] = await Promise.all([claude.use('tts'), claude.use('dictation')]);
      if (t) { this.tts = t; try { t.onLine(({ id }) => this.mark(id)); } catch (e) { } }
      if (d) { this.mic = d; Mic.bind(d); }
    } catch (e) { }
  },
  canSpeak() { return !!this.tts || ('speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function'); },
  read(root, label) { if (root) this.play(blocksOf(root), label); },
  async play(blocks, label = 'Reading aloud') {
    if (!blocks.length) return;
    const tok = ++this.tok; this.unmark(); this.blocks = blocks; Player.show(label);
    const lines = blocks.map((b, i) => ({ text: b.text.slice(0, 1900), id: String(i), rate: A11Y.rate }));
    if (this.tts) {
      this.mark('0');
      try { await this.tts.speak(lines); }
      catch (e) {
        if (e?.code === 'not_granted') { this.tts = null; toast('Claude’s voice is off here, so SmartStudy will use your browser’s voice.'); if (tok === this.tok) { this.tok++; return this.play(blocks, label); } }
        else if (e?.code === 'busy') toast('Finish speaking your answer first, then press Listen again.');
        else if (e?.code === 'rate_limited') toast('Read-aloud is busy. Try again in a moment.');
      }
      if (tok === this.tok) this.finish();
      return;
    }
    try {
      const synth = window.speechSynthesis; synth.cancel();
      lines.forEach((l, i) => {
        const u = new SpeechSynthesisUtterance(l.text); u.rate = A11Y.rate; u.lang = 'en-US';
        u.onstart = () => { if (tok === this.tok) this.mark(l.id); };
        if (i === lines.length - 1) u.onend = u.onerror = () => { if (tok === this.tok) this.finish(); };
        synth.speak(u);
      });
    } catch (e) { this.finish(); toast('Read-aloud isn’t available in this browser.'); }
  },
  mark(id) {
    this.unmark(); const b = this.blocks[+id];
    if (b?.el?.isConnected) {
      b.el.classList.add('reading');
      b.el.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' });
      if (Ruler.on) { const r = b.el.getBoundingClientRect(); Ruler.move(r.top + Math.min(r.height, 60) / 2); }
    }
  },
  unmark() { document.querySelectorAll('.reading').forEach(e => e.classList.remove('reading')); },
  stop() { this.tok++; try { this.tts?.stop(); } catch (e) { } try { window.speechSynthesis?.cancel(); } catch (e) { } this.finish(); },
  finish() { this.unmark(); Player.hide(); }
};
const Player = {
  show(label) { const p = document.getElementById('player'); if (!p) return; p.querySelector('span.lbl').textContent = label; p.hidden = false; },
  hide() { const p = document.getElementById('player'); if (p) p.hidden = true; }
};
const listenBtn = (target, what = 'this section') => Voice.canSpeak() ? `<button type="button" class="listen" data-act="listen" data-target="${target}" aria-label="Listen to ${esc(what)}">${ICON.speaker}<span>Listen</span></button>` : '';

// ── voice input: Claude's dictation on claude.ai, the browser's speech recognition elsewhere
const Mic = {
  target: null, base: '', rec: null, active: false, owner: null, blocked: false,
  bind(d) {
    d.onPartial(({ text }) => { if (this.target) this.target.value = (this.base + ' ' + text).trim(); });
    d.onFinal(({ text }) => { if (this.target) { this.base = (this.base + ' ' + text).trim(); this.target.value = this.base; this.target.dispatchEvent(new Event('input', { bubbles: true })); } });
    d.onState(({ state }) => { this.active = state === 'listening'; this.paint(); });
  },
  available() { return !this.blocked && (!!Voice.mic || !!(window.SpeechRecognition || window.webkitSpeechRecognition)); },
  toggle(btn) {
    if (this.active) return this.stop();
    const ta = document.getElementById(btn.dataset.target); if (!ta) return;
    this.target = ta; this.base = ta.value.trim(); this.owner = btn.dataset.target;
    if (Voice.mic) {
      const p = Voice.mic.start(); this.active = true; this.paint();
      Promise.resolve(p).catch(e => { this.active = false; this.paint(); if (e?.code === 'not_granted') { Voice.mic = null; toast('Voice input is off. You can keep typing.'); if (!this.available()) this.hideAll(); } });
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    try {
      const r = new SR(); r.lang = 'en-US'; r.interimResults = true;
      r.onresult = e => { let s = ''; for (const x of e.results) s += x[0].transcript; ta.value = (this.base + ' ' + s).trim(); };
      r.onend = () => { this.active = false; this.paint(); ta.dispatchEvent(new Event('input', { bubbles: true })); };
      r.onerror = e => { this.active = false; this.paint(); if (/not-allowed|service-not-allowed/.test(e.error)) { this.blocked = true; toast('Microphone access isn’t allowed here. You can keep typing.'); this.hideAll(); } };
      r.start(); this.rec = r; this.active = true; this.paint();
    } catch (e) { toast('Voice input isn’t available in this browser.'); }
  },
  stop() { try { Promise.resolve(Voice.mic?.stop()).catch(() => { }); } catch (e) { } try { this.rec?.stop(); } catch (e) { } this.active = false; this.paint(); },
  paint() { document.querySelectorAll('[data-act=mic]').forEach(b => { const on = this.active && b.dataset.target === this.owner; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Stop voice input' : 'Speak instead of typing'); }); },
  hideAll() { document.querySelectorAll('[data-act=mic]').forEach(b => b.hidden = true); }
};
const micBtn = target => Mic.available() ? `<button type="button" class="btn ghost mic" data-act="mic" data-target="${target}" aria-pressed="false" aria-label="Speak instead of typing">${ICON.mic}</button>` : '';

// ── tap-to-define key terms (first mention in each block)
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function linkTerms(html, t) {
  const terms = t.terms.map(([a, b]) => ({ w: a.replace(/\s*\(.*?\)\s*$/, '').trim(), d: b })).filter(x => x.w.length > 2 && !/\bvs\b/i.test(x.w));
  const used = new Set(); let inCode = false;
  return html.split(/(<[^>]+>)/).map(seg => {
    if (seg.startsWith('<')) { if (/^<code/i.test(seg)) inCode = true; if (/^<\/code/i.test(seg)) inCode = false; return seg; }
    if (inCode || !seg.trim()) return seg;
    const hits = [];
    terms.forEach((x, i) => { if (used.has(i)) return; const m = seg.match(new RegExp(`(^|[^\\w’'])(${reEsc(x.w)})(?![\\w])`, 'i')); if (m) hits.push({ i, at: m.index + m[1].length, len: m[2].length, word: m[2], d: x.d }); });
    hits.sort((a, b) => a.at - b.at);
    let out = '', pos = 0;
    for (const h of hits) {
      if (h.at < pos) continue; used.add(h.i);
      const id = 'def-' + uid();
      out += seg.slice(pos, h.at) + `<span class="termw"><button type="button" class="term" data-act="define" aria-expanded="false" aria-controls="${id}">${h.word}</button><span class="def" id="${id}" role="note" hidden>${esc(h.d)}</span></span>`;
      pos = h.at + h.len;
    }
    return out + seg.slice(pos);
  }).join('');
}
