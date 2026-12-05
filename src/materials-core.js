// ════════════════════════ My Materials: text logic ════════════════════════
// Pure functions only: no DOM and no app state, so build.js can self-test them.
const MAT_LIMITS = { pdfPages: 400, perMaterial: 1500000, total: 5000000, lessonScan: 60000, toClaude: 150000, minSection: 300, chunkChars: 6000, pagesPerChunk: 10 };

// ── Sections ──
// A section is { id, name, start, end }: character offsets into the material text.
const MD_HEAD = /^#{1,4}\s+\S/;
const WORD_HEAD = /^(chapter|unit|section|part|lesson|topic|module)\s+(\d+[\w.]*|[ivxlc]+\b|[A-Z]\b)/i;
const NUM_HEAD = /^\d+(\.\d+)*\.?\s+[A-Z]/;
function headingName(line) { return line.replace(/^#+\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 70); }
function isTitleLine(line) {
  const words = line.split(/\s+/);
  if (words.length > 10 || line.length > 70 || /[.,;:]$/.test(line) || !/[A-Za-z]{3}/.test(line)) return false;
  if (line === line.toUpperCase()) return true;
  if (!/^[A-Z]/.test(line)) return false;
  return words.every(w => !/^[a-z]{4,}/.test(w));
}
function lineHeadings(text) {
  const lines = [], re = /[^\n]*\n?/g; let m;
  while ((m = re.exec(text)) && m[0]) { lines.push({ s: m[0].trim(), at: m.index }); }
  const strong = [], weak = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].s; if (!l) continue;
    if (MD_HEAD.test(l) || (l.length <= 80 && WORD_HEAD.test(l)) || (l.length <= 80 && NUM_HEAD.test(l) && !/[.,;:?]$/.test(l))) strong.push({ title: headingName(l), offset: lines[i].at });
    else if (isTitleLine(l)) {
      let j = i + 1; while (j < lines.length && !lines[j].s) j++;
      if (j < lines.length && lines[j].s.length >= 60) weak.push({ title: headingName(l), offset: lines[i].at });
    }
  }
  if (strong.length >= 2) return strong;
  const all = [...strong, ...weak].sort((a, b) => a.offset - b.offset);
  return all.length >= 2 ? all : [];
}
function cleanHeads(list, len) {
  const out = [], seen = new Set();
  for (const h of [...(list || [])].filter(h => h && Number.isFinite(h.offset) && h.offset >= 0 && h.offset < len).sort((a, b) => a.offset - b.offset)) {
    if (seen.has(h.offset)) continue; seen.add(h.offset);
    out.push({ title: headingName(String(h.title || '')) || 'Untitled', offset: h.offset });
  }
  return out;
}
function chunkSections(text, pageStarts) {
  const len = text.length, out = [];
  const ps = (pageStarts || []).filter(n => Number.isFinite(n) && n >= 0 && n < len);
  if (ps.length >= 2) {
    const per = MAT_LIMITS.pagesPerChunk;
    for (let p = 0; p < ps.length; p += per) {
      const last = Math.min(p + per, ps.length);
      out.push({ name: last - p === 1 ? `Page ${p + 1}` : `Pages ${p + 1}–${last}`, start: p ? ps[p] : 0, end: last < ps.length ? ps[last] : len });
    }
    return out;
  }
  const target = MAT_LIMITS.chunkChars, max = Math.round(target * 1.25);
  let start = 0;
  while (start < len) {
    let end;
    if (len - start <= max) end = len;
    else {
      const win = text.slice(start + target / 2, start + max), mid = target / 2;
      const pick = re => { let best = -1, m; re.lastIndex = 0; while ((m = re.exec(win))) { const at = m.index + m[0].length; if (best < 0 || Math.abs(at - mid) < Math.abs(best - mid)) best = at; } return best; };
      let at = pick(/\n\s*\n/g); if (at < 0) at = pick(/[.!?]\s+/g); if (at < 0) at = pick(/\s+/g);
      end = at < 0 ? start + target : start + target / 2 + at;
    }
    out.push({ name: `Part ${out.length + 1}`, start, end });
    start = end;
  }
  return out;
}
function splitSections(text, hints = {}) {
  text = String(text || ''); const len = text.length;
  if (!text.trim()) return [];
  const outline = cleanHeads(hints.outline, len), headings = cleanHeads(hints.headings, len);
  const heads = outline.length >= 2 ? outline : headings.length >= 2 ? headings : lineHeadings(text);
  let secs;
  if (heads.length >= 2) {
    secs = heads.map((h, i) => ({ name: h.title, start: h.offset, end: i + 1 < heads.length ? heads[i + 1].offset : len }));
    const pre = text.slice(0, heads[0].offset);
    if (pre.trim().length >= MAT_LIMITS.minSection) secs.unshift({ name: 'Introduction', start: 0, end: heads[0].offset });
    else secs[0].start = 0;
    // Tiny sections join the next one (the last joins the one before).
    for (let i = 0; i < secs.length && secs.length > 1;) {
      const s = secs[i];
      if (text.slice(s.start, s.end).trim().length >= MAT_LIMITS.minSection) { i++; continue; }
      if (i + 1 < secs.length) { secs[i + 1].start = s.start; secs.splice(i, 1); }
      else { secs[i - 1].end = s.end; secs.splice(i, 1); }
    }
  } else secs = chunkSections(text, hints.pageStarts);
  while (secs.length > 150) {
    let k = 0; secs.forEach((s, i) => { if (s.end - s.start < secs[k].end - secs[k].start) k = i; });
    const j = k === 0 ? 1 : k === secs.length - 1 ? k - 1 : (secs[k - 1].end - secs[k - 1].start <= secs[k + 1].end - secs[k + 1].start ? k - 1 : k + 1);
    const a = Math.min(j, k), b = Math.max(j, k);
    secs[a] = { name: secs[a].name, start: secs[a].start, end: secs[b].end }; secs.splice(b, 1);
  }
  const used = {};
  return secs.map((s, i) => {
    let name = s.name; const base = name.toLowerCase();
    used[base] = (used[base] || 0) + 1; if (used[base] > 1) name += ` (${used[base]})`;
    return { id: 's' + i, name, start: s.start, end: s.end };
  });
}
const sectionText = (text, sec) => String(text || '').slice(sec.start, sec.end);

// ── Quotes ──
// Normalising both sides lets a genuine quote survive PDF quirks: ligatures, curly quotes,
// words split across lines, doubled spaces and punctuation differences.
function normQuote(s) {
  return String(s || '').normalize('NFKC').toLowerCase()
    .replace(/[‘’‚‛′`]/g, "'").replace(/[“”„‟″]/g, '"').replace(/[‐‑‒–—―−]/g, '-')
    .replace(/(\p{L})-\s*\n\s*(\p{L})/gu, '$1$2').replace(/(\p{L})-\s+(\p{Ll})/gu, '$1$2').replace(/(\p{L})-(\p{L})/gu, '$1$2')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
let quoteHay = { raw: null, norm: '' };
function quoteFound(quote, haystack) {
  const parts = String(quote || '').normalize('NFKC').split(/\.{3}|…/).map(normQuote).filter(Boolean);
  // Together the parts need 4+ words and 20+ characters, and each part 3+ words, so filler like "the … and" proves nothing.
  if (!parts.length || parts.some(p => p.split(' ').length < 3) || parts.join(' ').split(' ').length < 4 || parts.join(' ').length < 20) return false;
  if (quoteHay.raw !== haystack) quoteHay = { raw: haystack, norm: ' ' + normQuote(haystack) + ' ' };
  let at = 0;
  for (const p of parts) { const i = quoteHay.norm.indexOf(' ' + p + ' ', at); if (i < 0) return false; at = i + p.length + 1; }
  return true;
}

// ── Numbers ──
const MAT_SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
function numbersIn(s) {
  const t = String(s || '').replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + [...m].map(c => MAT_SUP[c]).join(''))
    .normalize('NFKC').replace(/[−–]/g, '-').replace(/(\d),(?=\d{3}\b)/g, '$1');
  const out = [], re = /(?:(?<![\w)])-)?\d+(?:\.\d+)?(?:\s*[x×*]\s*10\s*\^\s*(-?\d+)|\s*e(-?\d+)\b)?|10\s*\^\s*(-?\d+)/g; let m;
  while ((m = re.exec(t))) {
    if (m[3] != null) { out.push(Math.pow(10, +m[3])); continue; }
    const base = parseFloat(m[0]), exp = m[1] ?? m[2];
    out.push(exp != null ? base * Math.pow(10, +exp) : base);
  }
  return out;
}

// ════════════════════════ The basic engine (no AI) ════════════════════════
// Everything it makes is built from sentences in the notes, so every item carries a verbatim quote.
const TOO_LITTLE = 'Your notes don’t have enough clear definitions or key sentences for this. Tip: add the glossary or definitions section, or notes written as “term: meaning”.';
const MAT_STOP = new Set(('a about above across after again against all almost alone along already also although always am among an and another any anyone anything are around as at away back be became because become becomes been before being below between both but by came can cannot could did different do does doing done down during each either else enough even ever every example first for from further get gets getting give given gives go goes going gone got had has have having he her here hers him his how however if in inside into is it its itself just keep kept know known last least less let like likely made make makes making many may maybe me might mine more most mostly much must my near need needs never new next no nobody none nor not nothing now of off often on once one only onto or other others our ours out over own part per perhaps put quite rather really same say says second see seem seems several shall she should show shown shows side since so some something sometimes still such take taken takes than that the their theirs them then there these they thing things think third this those though three through thus to together too took toward two under until up upon us use used uses using usually very via was way ways we well went were what whatever when where whether which while who whole whom whose why will with within without would yet you your yours called means mean meaning refers refer known include includes including another important simply always find found look looks number numbers amount time times each many much often one two three four five six seven eight nine ten lot lots kind kinds type types form forms same also well good better best great small large big little long short high low part parts point points case cases fact facts result results end ends way').split(' '));
const PRONOUN_START = /^(it|this|that|these|those|there|here|he|she|we|they|you|i|what|which|who|then|so|but|and|or|because|if|when|while)\b/i;
const DETERMINER = /^(its|one|any|some|another|each|every|all|no|our|my|his|her|their|such|both|other|many|most|much|few|several|more|less|your)\b/i;
const LABEL = /^(worked example|example|for example|common mistake|mistake|note|tip|answer|question|step|first|second|third|finally|remember|summary|key point|warning|hint|solution|exercise)s?\b/i;
function cleanLines(text) {
  return String(text || '').split('\n').map(l => l.trim()).filter(l => l && !/^#{1,6}\s/.test(l)).map(l => l.replace(/^[-•*▪◦]\s+|^\d+[.)]\s+/, ''));
}
// Verbatim sentences, headings left out.
function sentencesOf(text) {
  const out = [];
  for (const l of cleanLines(text)) for (const s of l.split(/(?<=[.!?])\s+(?=[A-Z“"‘'(\d])/)) { const t = s.trim(); if (t) out.push(t); }
  return out;
}
const words = s => normQuote(s).split(' ').filter(Boolean);
const capFirst = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// Blanks the first whole-word use of term, so "boat" never blanks part of "boats" and "mole" never part of "molecule".
function blankOut(sentence, term) {
  const t = String(term || '').trim(); if (!t) return null;
  const m = new RegExp('(^|[^\\p{L}\\p{N}])(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\p{L}\\p{N}])', 'iu').exec(sentence);
  if (!m) return null;
  const i = m.index + m[1].length;
  return sentence.slice(0, i) + '_____' + sentence.slice(i + m[2].length);
}
// The one other spelling a fill-in-the-blank answer may take: a regular plural.
const pluralOf = k => /(s|x|z|ch|sh)$/.test(k) ? (/(ss|x|z|ch|sh)$/.test(k) ? k + 'es' : k) : /[^aeiou]y$/.test(k) ? k.slice(0, -1) + 'ies' : k + 's';
function defOf(sentence) {
  const l = sentence.replace(/\s+/g, ' ').trim(); let m;
  const verb = t => /[^s]s$/i.test(t) ? 'are' : 'is', tidy = d => d.trim().replace(/\.$/, '');
  // A "strong" definition reads like one ("X is a ...", "X means ...", "X: ..."), so it can feed term cards and
  // multiple choice. Other "X is ..." sentences are only good enough for fill-in-the-blank.
  const badTerm = t => PRONOUN_START.test(t) || /\b(that|which|who|whose|where)\b/i.test(t) || DETERMINER.test(t) || LABEL.test(t) || /^\d/.test(t) || MAT_STOP.has(t.toLowerCase());
  const badDef = d => /^(how|what|why|when|where|which|who)\b/i.test(d) || /\?$/.test(d);
  if ((m = l.match(/^\*\*([^*]{2,48})\*\*\s*(?::|–|—|-|\bis\b|\bare\b|\bmeans\b|\brefers to\b)\s*(.{8,300})$/i)) && !badDef(m[2])) return { term: m[1].trim(), def: tidy(m[2]), verb: verb(m[1]), strong: true };
  if ((m = l.match(/^([A-Za-z][^:]{2,48}):\s+(.{8,300})$/)) && m[1].split(' ').length <= 4 && !badTerm(m[1]) && !badDef(m[2])) return { term: m[1].replace(/\*\*/g, '').trim(), def: tidy(m[2]), verb: verb(m[1]), strong: true };
  if ((m = l.match(/^([A-Za-z][\w'’()]*(?:\s+[\w'’()]+){0,3}?)\s+[–—]\s+(.{8,300})$/)) && !badTerm(m[1]) && !badDef(m[2])) return { term: m[1].trim(), def: tidy(m[2]), verb: verb(m[1]), strong: true };
  if ((m = l.match(/^(?:an?\s+|the\s+)?([A-Za-z][\w'’()-]*(?:\s+[\w'’()-]+){0,3}?)\s+(is|are|means|refers to)\s+(.{8,300}?)\.?$/i))) {
    const term = m[1].trim(), def = m[3].trim().replace(/\.$/, '');
    if (badTerm(term) || badDef(def) || /^\d/.test(def)) return null;
    const strong = /^(means|refers to)$/i.test(m[2]) || /^(an?|the|one of the|any|something|someone|when|how|a type of|a kind of)\s/i.test(def);
    return { term, def, verb: m[2].toLowerCase() === 'are' ? 'are' : 'is', strong };
  }
  return null;
}
function keyTerms(text, max = 40) {
  const sents = sentencesOf(text), out = [], seen = new Set(), lc = normQuote(text);
  const count = t => { const n = normQuote(t); if (!n) return 0; let c = 0, i = 0; const h = ' ' + lc + ' '; while ((i = h.indexOf(' ' + n, i)) >= 0) { c++; i += n.length; } return c; };
  for (const s of sents) {
    const d = defOf(s); if (!d) continue;
    const k = normQuote(d.term); if (!k || seen.has(k) || d.term.length < 2) continue;
    seen.add(k); out.push({ term: d.term, def: d.def, quote: s.replace(/\*\*|__/g, ''), count: count(d.term), verb: d.verb || 'is', strong: !!d.strong });
  }
  // Frequent words and two-word phrases that are not common English.
  const freq = {};
  for (const s of sents) {
    const w = words(s);
    for (let i = 0; i < w.length; i++) {
      const a = w[i];
      if (a.length >= 4 && !MAT_STOP.has(a) && !/^\d/.test(a)) freq[a] = (freq[a] || 0) + 1;
      const b = w[i + 1];
      if (b && a.length >= 3 && b.length >= 3 && !MAT_STOP.has(a) && !MAT_STOP.has(b) && !/\d/.test(a + b)) { const p = a + ' ' + b; freq[p] = (freq[p] || 0) + 1; }
    }
  }
  // Single words need 3 uses and phrases 2, so everyday verbs rarely become "key terms".
  const cands = Object.entries(freq).filter(([t, c]) => c >= (t.includes(' ') ? 2 : 3)).sort((x, y) => (y[1] + (y[0].includes(' ') ? 1 : 0)) - (x[1] + (x[0].includes(' ') ? 1 : 0)));
  for (const [t, c] of cands) {
    if (out.length >= max) break;
    if (seen.has(t) || [...seen].some(k => k.includes(t))) continue;
    const quote = sents.find(s => (' ' + normQuote(s) + ' ').includes(' ' + t + ' ') && words(s).length >= 4 && words(s).length <= 45);
    if (!quote) continue;
    seen.add(t); out.push({ term: t, def: null, quote: quote.replace(/\*\*|__/g, ''), count: c });
  }
  return out.slice(0, max);
}
// Round-robin over sections so a set covers every chosen section.
function interleave(lists) { const out = []; for (let i = 0; lists.some(l => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]); return out; }
const okSentence = s => { const n = words(s).length; return n >= 4 && n <= 45 && normQuote(s).length >= 20; };
function partTerms(parts) {
  const seen = new Set();
  return parts.map(p => keyTerms(p.text).filter(t => { const k = normQuote(t.term); if (seen.has(k) || !okSentence(t.quote)) return false; seen.add(k); return true; }).map(t => ({ ...t, c: p.name })));
}
// The basic engine needs at least two sentences that read like definitions. Without them (a story, a list of
// numbers) frequent words alone would make cards that blank out names and places.
const fewDefs = per => per.flat().filter(t => t.strong).length < 2;
function basicCards(parts, opts = {}) {
  const n = Math.max(1, Math.min(30, opts.n || 12)), style = opts.style || 'mix';
  const per = partTerms(parts);
  if (fewDefs(per)) return { items: [], note: TOO_LITTLE };
  const make = (t, kind) => {
    if (kind === 'term' && t.strong) return { f: capFirst(t.term), b: capFirst(t.def), c: t.c, quote: t.quote, src: 'basic' };
    if (kind === 'qa' && t.strong) return { f: `What ${t.verb || 'is'} ${/^[A-Z]{2}|^[A-Z][a-z]*[A-Z]/.test(t.term) ? t.term : t.term.toLowerCase()}?`, b: capFirst(t.def), c: t.c, quote: t.quote, src: 'basic' };
    if (kind === 'blank' && t.term.split(' ').length <= 4) { const f = blankOut(t.quote, t.term); if (f && f !== t.quote) return { f, b: capFirst(t.term), c: t.c, quote: t.quote, src: 'basic' }; }
    return null;
  };
  const kinds = style === 'mix' ? ['term', 'blank', 'qa'] : [style];
  let k = 0;
  const items = interleave(per.map(list => list.map(t => {
    if (style !== 'mix') return make(t, style);
    for (let j = 0; j < kinds.length; j++) { const c = make(t, kinds[(k + j) % kinds.length]); if (c) { k++; return c; } }
    return null;
  }).filter(Boolean))).slice(0, n);
  if (items.length < 4) return { items: [], note: TOO_LITTLE };
  return { items, note: items.length < n ? `Your notes had enough for ${items.length} cards.` : '' };
}
const LEVELS = ['intro', 'core', 'challenge'];
function basicTest(parts, opts = {}) {
  const n = Math.max(1, Math.min(20, opts.n || 8)), types = opts.types?.length ? opts.types : ['mcq', 'short'];
  const unsupported = types.filter(t => t === 'tf' || t === 'num'), weak = opts.weak || [];
  const per = partTerms(parts), defs = per.flat().filter(t => t.strong && t.term.length <= 40);
  const out = [], used = new Set();
  const mcq = t => {
    const others = defs.filter(o => normQuote(o.term) !== normQuote(t.term) && !normQuote(o.term).includes(normQuote(t.term)) && !normQuote(t.term).includes(normQuote(o.term)));
    if (others.length < 3) return null;
    const desc = blankOut(t.def, t.term) || t.def;
    const opts4 = [capFirst(t.term), ...others.sort((a, b) => Math.abs(a.term.length - t.term.length) - Math.abs(b.term.length - t.term.length)).slice(0, 3).map(o => capFirst(o.term))];
    if (new Set(opts4.map(o => o.toLowerCase())).size < 4) return null;
    const o = opts4.sort(() => 0).sort((a, b) => a.localeCompare(b));
    return { type: 'mcq', level: 'intro', c: t.c, q: `Which term matches this description? “${capFirst(desc)}”`, o, a: o.indexOf(capFirst(t.term)), why: t.quote, mis: '', hint: '', quote: t.quote, src: 'basic' };
  };
  const short = t => {
    if (t.term.length < 3) return null;
    const s = blankOut(t.quote, t.term); if (!s || s === t.quote) return null;
    const k = String(t.term).toLowerCase().replace(/[’‘]/g, "'");
    return { type: 'short', level: words(t.quote).length > 25 ? 'challenge' : 'core', c: t.c, q: `Fill in the blank: “${s}”`, a: t.term, kw: [[...new Set([k, pluralOf(k)])]], need: 1, whole: true, why: t.quote, mis: '', hint: '', quote: t.quote, src: 'basic' };
  };
  const want = types.filter(t => t === 'mcq' || t === 'short');
  if (want.length) {
    let k = 0;
    const lists = per.map(list => list.map(t => {
      for (let j = 0; j < want.length; j++) { const kind = want[(k + j) % want.length]; const q = kind === 'mcq' ? (t.strong ? mcq(t) : null) : short(t); if (q) { k++; return q; } }
      return null;
    }).filter(Boolean));
    for (const q of interleave(lists)) { const key = normQuote(q.quote) + q.type; if (!used.has(key)) { used.add(key); out.push(q); } }
  }
  if (out.length < 4) return { items: [], unsupported, note: TOO_LITTLE };
  const d = opts.difficulty || 'mixed', rank = q => (weak.includes(q.c) ? weak.indexOf(q.c) / 100 : 10) + (d === 'mixed' ? 0 : q.level === d ? 0 : 1 + Math.abs(LEVELS.indexOf(q.level) - LEVELS.indexOf(d)));
  const items = out.map((q, i) => [q, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]).slice(0, n);
  return { items, unsupported, note: items.length < n ? `Your notes had enough for ${items.length} questions.` : '' };
}
function basicSummary(parts, opts = {}) {
  const per = opts.length === 'detailed' ? 5 : 2, cap = opts.length === 'detailed' ? Infinity : 8, format = opts.format || 'both';
  const terms = keyTerms(parts.map(p => p.text).join('\n\n'), 60);
  const weight = {}; for (const t of terms) weight[normQuote(t.term)] = (t.def ? 3 : 1) + Math.min(t.count, 5) / 5;
  const blocks = []; let total = 0;
  if (format !== 'terms') for (const p of parts) {
    const ss = sentencesOf(p.text).filter(okSentence);
    const scored = ss.map((s, i) => { const n = ' ' + normQuote(s) + ' '; let sc = i < 2 ? 2 : 0; for (const k in weight) if (n.includes(' ' + k + ' ')) sc += weight[k]; return { s, i, sc }; });
    const room = Math.min(per, cap - total); if (room <= 0) break;
    const top = scored.filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, room).sort((a, b) => a.i - b.i);
    if (!top.length) continue;
    total += top.length;
    blocks.push({ section: p.name, bullets: top.map(x => ({ text: x.s, quote: x.s })) });
  }
  const tl = format === 'bullets' ? [] : partTerms(parts).flat().filter(t => t.strong).map(t => ({ term: capFirst(t.term), def: capFirst(t.def), section: t.c }));
  return { blocks, terms: tl };
}
function passagesOf(text) {
  const paras = cleanLines(text).join('\n').split(/\n\s*\n|\n(?=[A-Z])/).map(p => p.replace(/\s+/g, ' ').trim()).filter(p => p.length > 30);
  const out = [];
  for (const p of paras) { if (p.length <= 520) out.push(p); else { let buf = ''; for (const s of p.match(/[^.!?]+[.!?]+|\S[^.!?]*$/g) || [p]) { if ((buf + s).length > 480 && buf) { out.push(buf.trim()); buf = ''; } buf += s; } if (buf.trim()) out.push(buf.trim()); } }
  return out;
}
function basicAsk(parts, question) {
  const qw = [...new Set(words(question).filter(w => w.length > 2 && !MAT_STOP.has(w)))];
  const stem = w => w.length > 5 ? w.slice(0, w.length - 2) : w;
  const hits = [];
  for (const p of parts) for (const [i, ps] of passagesOf(p.text).entries()) {
    const n = ' ' + normQuote(ps) + ' ';
    let sc = 0; for (const w of qw) if (n.includes(' ' + w + ' ')) sc += 2; else if (n.includes(' ' + stem(w))) sc += 1;
    if (qw.length >= 2) for (let j = 0; j + 1 < qw.length; j++) if (n.includes(' ' + qw[j] + ' ' + qw[j + 1] + ' ')) sc += 2;
    if (sc >= 2) hits.push({ sc, i, section: p.name, text: ps });
  }
  const top = hits.sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, 2);
  if (!top.length) return { text: `I couldn’t find that in your notes. Try asking about ${listAnd(parts.slice(0, 3).map(p => p.name))}.`, hits: 0 };
  return { text: top.map(h => `From your notes (${h.section}):\n\n“${h.text}”`).join('\n\n'), hits: top.length };
}
const listAnd = a => a.length < 2 ? (a[0] || 'another part') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// True when the text has a number followed by a unit, so calculation questions make sense.
const UNIT_RE = /\d(?:[.,]\d+)?\s?(?:g\/mol|mol|kg|mg|g|km|cm|mm|nm|m\/s²|m\/s|m|s|ms|min|N|J|kJ|W|kW|V|A|mA|Ω|Hz|K|°C|°F|L|mL|dm³|cm³|m³|Pa|kPa|atm)(?![A-Za-z])/;
const hasUnits = text => UNIT_RE.test(String(text || ''));
// The basic engine's chat replies. kind is a chip ('explain', 'example', 'terms', 'quiz') or empty for a typed question.
function basicChat(parts, question, kind) {
  if (!parts.length) return 'The text of this material isn’t on this device, so I can’t search it here.';
  const names = listAnd(parts.slice(0, 3).map(p => p.name));
  if (kind === 'explain') {
    const p = parts[0], b = basicSummary([p], { length: 'short', format: 'bullets' }).blocks[0];
    if (!b) return `I couldn’t pick out key sentences in ${p.name}. Try asking a question about it.`;
    return `From your notes (${p.name}):\n\n${b.bullets.map(x => '- “' + x.text + '”').join('\n')}${parts.length > 1 ? '\n\nThat’s the first section you chose. Tick just one section to hear about another.' : ''}`;
  }
  if (kind === 'example') {
    const hits = [];
    for (const p of parts) for (const ps of passagesOf(p.text)) if (/\b(for example|for instance|e\.g\.|example|such as)\b/i.test(ps)) hits.push(`From your notes (${p.name}):\n\n“${ps}”`);
    return hits.length ? hits.slice(0, 2).join('\n\n') : `I couldn’t find an example in ${names}. Claude can write new examples when SmartStudy is opened on claude.ai.`;
  }
  if (kind === 'terms') {
    const ts = partTerms(parts).flat().filter(t => t.strong).slice(0, 8);
    return ts.length ? `Key terms from your notes:\n\n${ts.map(t => `- **${capFirst(t.term)}**: ${t.def} (${t.c})`).join('\n')}` : 'I couldn’t find clear definitions in these sections. Tip: notes written as “term: meaning” work best.';
  }
  if (kind === 'quiz') return basicQuiz(parts).text;
  return basicAsk(parts, question).text;
}
// One practice question for the chat. The answer stays hidden until the student replies.
function basicQuiz(parts) {
  if (!parts.length) return { text: 'The text of this material isn’t on this device, so I can’t search it here.', item: null };
  const qs = basicTest(parts, { n: 20, types: ['short', 'mcq'] }).items;
  if (!qs.length) return { text: TOO_LITTLE, item: null };
  const q = qs[Math.floor(Math.random() * qs.length)];
  return { text: `Try this one from **${q.c}**:\n\n${q.q}${q.type === 'mcq' ? '\n\n' + q.o.map((o, i) => 'ABCDEF'[i] + '. ' + o).join('\n') : ''}\n\nType your answer and I’ll check it.`, item: q };
}
// Checks the student's reply to that question. Multiple choice takes a letter or the option's words.
function basicQuizCheck(q, given) {
  let g = String(given || '').trim();
  if (q.type === 'mcq') {
    const L = g.replace(/[.)\s]/g, '').toUpperCase(), i = 'ABCDEF'.indexOf(L);
    if (L.length === 1 && i >= 0 && i < q.o.length) g = q.o[i];
    else g = q.o.find(o => normQuote(o) === normQuote(g)) || g;
  }
  const ok = gradeLocal(q, g).correct, ans = q.type === 'mcq' ? q.o[q.a] : q.a;
  return `${ok ? 'Right!' : `Not quite. The answer is **${ans}**.`} From your notes (${q.c}): “${q.quote}”`;
}

// ════════════════════════ Checking what Claude wrote ════════════════════════
const str = (v, max = 600) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : typeof v === 'number' ? String(v) : '';
function placeQuote(quote, section, parts) {
  if (!quote) return null;
  const all = parts.map(p => p.text).join('\n\n');
  if (!quoteFound(quote, all)) return null;
  const named = parts.find(p => p.name === section);
  if (named && quoteFound(quote, named.text)) return named.name;
  const home = parts.find(p => quoteFound(quote, p.text));
  return home ? home.name : named ? named.name : null;
}
const listOf = (v, key) => Array.isArray(v) ? v : Array.isArray(v?.[key]) ? v[key] : [];
function cleanClaudeCards(v, parts) {
  const items = []; let dropped = 0;
  for (const c of listOf(v, 'cards')) {
    const f = str(c?.front, 300), b = str(c?.back), quote = str(c?.quote, 400), sec = placeQuote(quote, str(c?.section, 120), parts);
    if (!f || !b || !sec) { dropped++; continue; }
    if (items.length < 30) items.push({ f, b, c: sec, quote, src: 'live' });
  }
  return { items, dropped };
}
const close = (a, b) => Math.abs(a - b) <= Math.max(Math.abs(b) * 0.01, 1e-9);
function calcOK(question, working, answer) {
  const qn = numbersIn(question), wn = numbersIn(working);
  if (!qn.length || !wn.length || !Number.isFinite(answer)) return false;
  const used = qn.filter(x => wn.some(w => close(w, x))).length;
  // The answer is the last number in the working, or the first one after the last "=" ("= 0.5 mol of CO2").
  const tail = String(working).includes('=') ? numbersIn(String(working).split('=').pop()) : [];
  return used >= Math.min(2, qn.length) && (close(wn[wn.length - 1], answer) || (tail.length > 0 && close(tail[0], answer)));
}
function hintLeaks(q) {
  if (!q.hint) return false;
  const ans = String(q.type === 'mcq' ? (q.key ?? q.o?.[q.a]) : q.a ?? '').toLowerCase().trim();
  if (!ans) return false;
  const h = ' ' + normQuote(q.hint) + ' ', a = normQuote(ans), qq = ' ' + normQuote(q.q) + ' ';
  if (!a || (q.type === 'short' && a.split(' ').length > 4)) return false;
  if (q.tf) return h.includes(' ' + a + ' ');
  return (a.length > 1 || /\d/.test(a)) && h.includes(' ' + a + ' ') && !qq.includes(' ' + a + ' ');
}
function cleanClaudeQuestions(v, parts) {
  const items = []; let dropped = 0;
  for (const x of listOf(v, 'questions')) {
    const type = str(x?.type, 10).toLowerCase(), q = str(x?.question, 600), quote = str(x?.quote, 400);
    const c = placeQuote(quote, str(x?.section, 120), parts);
    const base = { level: LEVELS.includes(x?.level) ? x.level : 'core', c, q, why: str(x?.why) || `From your notes: “${quote}”`, mis: str(x?.misconception || x?.mis), hint: str(x?.hint, 300), quote, src: 'live' };
    let item = null;
    if (!q || !c) item = null;
    else if (type === 'tf') {
      const ans = x.answer === true || /^true$/i.test(String(x.answer)) ? true : x.answer === false || /^false$/i.test(String(x.answer)) ? false : null;
      if (ans != null) item = { ...base, type: 'mcq', tf: true, o: ['True', 'False'], a: ans ? 0 : 1 };
    } else if (type === 'mcq') {
      const o = Array.isArray(x.options) ? x.options.map(s => str(s, 200)) : [];
      let a = Number.isInteger(x.answer) ? x.answer : typeof x.answer === 'string' ? o.findIndex(s => s.toLowerCase() === x.answer.trim().toLowerCase()) : -1;
      if (o.length >= 2 && o.length <= 6 && o.every(Boolean) && new Set(o.map(s => s.toLowerCase())).size === o.length && a >= 0 && a < o.length) item = { ...base, type: 'mcq', o, a };
    } else if (type === 'short') {
      const a = str(x.answer, 300);
      let kw = Array.isArray(x.keywords) ? x.keywords.map(g => (Array.isArray(g) ? g : [g]).map(k => str(k, 60).toLowerCase().replace(/[’‘]/g, "'")).filter(Boolean)).filter(g => g.length) : [];
      if (!kw.length && a) kw = words(a).filter(w => w.length > 3 && !MAT_STOP.has(w)).slice(0, 2).map(w => [w]);
      if (a && kw.length) item = { ...base, type: 'short', a, kw, need: Number.isInteger(x.need) && x.need >= 1 && x.need <= kw.length ? x.need : kw.length };
    } else if (type === 'num') {
      const a = typeof x.answer === 'number' ? x.answer : parseNum(x.answer);
      const unit = str(x.unit, 20);
      if (Number.isFinite(a) && unit && calcOK(q, str(x.working, 600), a)) item = { ...base, type: 'num', a, unit, tol: 0.02, working: str(x.working, 600) };
    }
    if (!item) { dropped++; continue; }
    if (hintLeaks(item)) item.hint = '';
    if (items.length < 20) items.push(item);
  }
  return { items, dropped };
}
function cleanClaudeSummary(v, parts) {
  const blocks = [], terms = []; let dropped = 0;
  const all = normQuote(parts.map(p => p.text).join('\n\n'));
  for (const b of listOf(v, 'blocks')) {
    for (const x of Array.isArray(b?.bullets) ? b.bullets : []) {
      const text = str(x?.text ?? x, 500), quote = str(x?.quote, 400), sec = placeQuote(quote, str(b?.section, 120), parts);
      if (!text || !sec) { dropped++; continue; }
      let blk = blocks.find(k => k.section === sec); if (!blk) blocks.push(blk = { section: sec, bullets: [] });
      blk.bullets.push({ text, quote });
    }
  }
  blocks.sort((a, b) => parts.findIndex(p => p.name === a.section) - parts.findIndex(p => p.name === b.section));
  for (const t of listOf(v, 'terms')) {
    const term = str(t?.term, 80), def = str(t?.def ?? t?.definition, 400);
    if (!term || !def || !(' ' + all + ' ').includes(' ' + normQuote(term) + ' ')) { dropped++; continue; }
    // The meaning must come from the notes too: at least half its key words appear in them.
    const sig = words(def).filter(w => w.length >= 4 && !MAT_STOP.has(w));
    const inNotes = w => (' ' + all + ' ').includes(' ' + w + ' ') || (w.endsWith('s') && (' ' + all + ' ').includes(' ' + w.slice(0, -1) + ' '));
    if (sig.length && sig.filter(inNotes).length / sig.length < 0.5) { dropped++; continue; }
    const sec = str(t?.section, 120);
    terms.push({ term, def, section: parts.some(p => p.name === sec) ? sec : (parts.find(p => normQuote(p.text).includes(normQuote(term)))?.name || '') });
  }
  return { blocks, terms, dropped };
}
