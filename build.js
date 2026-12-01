// Validates the knowledge base, self-tests the answer checker, and assembles docs/index.html.
const fs = require('fs'), path = require('path');
const src = p => path.join(__dirname, 'src', p);
const KB = require(src('kb.js')), SAMPLE = require(src('sample.js')), SUPPORT = require(src('support.js'));

const CHECK_CONCEPT = {
  'g10-math-linear': 'Slope', 'g10-phys-motion': 'Speed vs velocity', 'g10-chem-reactions': 'Balancing equations', 'g10-bio-cells': 'Organelles', 'g10-cs-basics': 'Data types',
  'g11-math-quadratics': 'Vertex form', 'g11-phys-circuits': 'Current', 'g11-phys-forces': 'Newton’s first law', 'g11-chem-stoich': 'Mole ratios', 'g11-bio-genetics': 'Dominant and recessive', 'g11-cs-loops': 'For loops',
  'g12-math-derivatives': 'Power rule', 'g12-phys-momentum': 'Momentum', 'g12-chem-acids': 'pH scale', 'g12-bio-protein': 'Transcription', 'g12-cs-algorithms': 'Linear vs binary search'
};

const errs = [];
// Accessibility content: a plain-language version per topic and one strategy hint per question.
for (const t of KB.topics) {
  t.simple = SUPPORT.simple[t.id];
  (SUPPORT.hints[t.id] || []).forEach((h, i) => { if (t.qs[i]) t.qs[i].hint = h; });
}
const err = (t, m) => errs.push(`${t}: ${m}`);
for (const g of [10, 11, 12]) for (const s of KB.subjects) if (!KB.topics.some(t => t.grade === g && t.subject === s.id)) err('coverage', `no topic for grade ${g} ${s.id}`);
const ids = new Set();
for (const t of KB.topics) {
  if (ids.has(t.id)) err(t.id, 'duplicate id'); ids.add(t.id);
  const concepts = t.sections.map(s => s.c);
  t.check.c = CHECK_CONCEPT[t.id]; if (!concepts.includes(t.check.c)) err(t.id, `check concept ${t.check.c} not a section`);
  if (concepts.length < 3) err(t.id, 'needs 3+ sections');
  if (t.qs.length < 6) err(t.id, 'needs 6 questions');
  for (const lv of ['intro', 'core', 'challenge']) if (!t.qs.some(q => q.level === lv)) err(t.id, `no ${lv} question`);
  if (!(t.check.a >= 0 && t.check.a < t.check.o.length)) err(t.id, 'check answer index');
  for (const [f, b, c] of t.cards) if (c && !concepts.includes(c)) err(t.id, `card concept ${c}`);
  t.qs.forEach((q, i) => {
    if (!concepts.includes(q.c)) err(t.id, `q${i} concept ${q.c}`);
    if (!q.why) err(t.id, `q${i} missing why`);
    if (q.type === 'mcq' && !(q.a >= 0 && q.a < q.o.length && new Set(q.o).size === q.o.length)) err(t.id, `q${i} mcq`);
    if (q.type === 'num' && typeof q.a !== 'number') err(t.id, `q${i} num answer`);
    if (q.type === 'short' && !(Array.isArray(q.kw) && q.kw.length)) err(t.id, `q${i} short keywords`);
  });
  for (const x of ['summary', 'analogy', 'simple']) if (!t[x]) err(t.id, `missing ${x}`);
  if ((SUPPORT.hints[t.id] || []).length !== t.qs.length) err(t.id, `needs ${t.qs.length} hints, has ${(SUPPORT.hints[t.id] || []).length}`);
  t.qs.forEach((q, i) => {
    if (!q.hint) return;
    const ans = q.type === 'mcq' ? q.o[q.a] : String(q.a);
    if (q.type !== 'short' && ans.length > 1 && q.hint.toLowerCase().includes(ans.toLowerCase()) && !q.q.toLowerCase().includes(ans.toLowerCase())) err(t.id, `q${i} hint gives the answer away: ${ans}`);
  });
}
for (const a of SAMPLE.attempts) { const t = KB.topics.find(t => t.id === a.topicId); if (!t) err('sample', a.topicId); else for (const [qi] of a.answers) if (!t.qs[qi]) err('sample', `${a.topicId} q${qi}`); }

// Self-test the answer checker: model answers must pass, obvious wrong answers must fail.
const gradeSrc = fs.readFileSync(src('grade.js'), 'utf8');
const { gradeLocal } = new Function(gradeSrc + '\nreturn { gradeLocal, parseNum };')();
const wrongShort = ['I don\'t know', 'idk', 'because'];
for (const t of KB.topics) t.qs.forEach((q, i) => {
  const model = q.type === 'mcq' ? q.o[q.a] : q.type === 'num' ? String(q.a).replace('-', '−') + (q.unit ? ' ' + q.unit : '') : q.a;
  if (!gradeLocal(q, model).correct) err(t.id, `q${i} model answer fails checker: ${model}`);
  if (q.type === 'mcq' && gradeLocal(q, q.o[(q.a + 1) % q.o.length]).correct) err(t.id, `q${i} wrong option passes`);
  if (q.type === 'num' && gradeLocal(q, String(q.a + Math.max(1, Math.abs(q.a))) ).correct) err(t.id, `q${i} wrong number passes`);
  if (q.type === 'short') for (const w of wrongShort) if (gradeLocal(q, w).correct) err(t.id, `q${i} "${w}" passes`);
});
const extra = [[{ type: 'num', a: -5 }, '-5 m/s²', true], [{ type: 'num', a: -5 }, '5', false], [{ type: 'num', a: 43.9, tol: 0.02 }, '44 g', true], [{ type: 'num', a: 10, tolAbs: 1 }, '11', true], [{ type: 'num', a: 1000 }, '1,000', true]];
for (const [q, g, want] of extra) if (gradeLocal(q, g).correct !== want) err('checker', `${g} vs ${q.a}`);

if (errs.length) { console.error('VALIDATION FAILED\n' + errs.join('\n')); process.exit(1); }

const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const js = ['grade.js', 'app-core.js', 'a11y.js', 'app-views.js', 'app-study.js'].map(f => fs.readFileSync(src(f), 'utf8')).join('\n');
let html = fs.readFileSync(src('index.html'), 'utf8');
// Text size: every font size scales with --ts, so "Larger text" enlarges words without zooming the layout.
const css = fs.readFileSync(src('style.css'), 'utf8')
  .replace(/font-size:\s*(clamp\([^;{}]*?\)|[\d.]+px)(?!\s*\/\*fixed\*\/)/g, (m, v) => `font-size:calc(${v}*var(--ts,1))`)
  .replace(/font:\s*((?:\d{3}\s+)?)(clamp\([^)]*\)|[\d.]+px)/g, (m, w, v) => `font:${w}calc(${v}*var(--ts,1))`)
  .replace(/height:clamp\(280px,42vh,360px\)/, 'height:calc(clamp(280px,42vh,360px)*var(--ts,1))');
html = html.replace('/*__CSS__*/', () => css)
  .replace('/*__KB__*/', () => json(KB)).replace('/*__SAMPLE__*/', () => json(SAMPLE)).replace('/*__JS__*/', () => js);
fs.mkdirSync(path.join(__dirname, 'docs'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'docs', 'index.html'), html);
fs.writeFileSync(path.join(__dirname, 'docs', 'knowledge-base.json'), JSON.stringify(KB, null, 2));
console.log(`OK: ${KB.topics.length} topics, ${KB.topics.reduce((s, t) => s + t.qs.length, 0)} questions, ${KB.topics.reduce((s, t) => s + t.cards.length, 0)} cards. docs/index.html ${(html.length / 1024).toFixed(0)} KB`);
