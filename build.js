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

// Self-test the My Materials text logic (src/materials-core.js), which has no DOM and no state.
(function materialsSelfTest() {
  let M;
  try {
    const NAMES = ['gradeLocal', 'norm', 'parseNum', 'splitSections', 'sectionText', 'quoteFound', 'normQuote', 'numbersIn', 'MAT_LIMITS',
      'keyTerms', 'basicCards', 'basicTest', 'basicSummary', 'basicAsk', 'cleanClaudeCards', 'cleanClaudeQuestions', 'cleanClaudeSummary', 'calcOK', 'hintLeaks', 'TOO_LITTLE', 'hasUnits', 'basicChat', 'blankOut', 'basicQuiz', 'basicQuizCheck'];
    M = new Function(gradeSrc + '\n' + fs.readFileSync(src('materials-core.js'), 'utf8') +
      `\nreturn { ${NAMES.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`).join(', ')} };`)();
  } catch (e) { err('materials-core', 'could not load: ' + e.message); return; }
  const { splitSections, sectionText, quoteFound, numbersIn, MAT_LIMITS } = M;
  let n = 0;
  const want = (actual, expected, label) => { n++; const a = JSON.stringify(actual), b = JSON.stringify(expected); if (a !== b) err('materials-core', `${label || 'check ' + n}: got ${a.slice(0, 160)}, want ${b.slice(0, 160)}`); };
  const guard = (label, f) => { try { f(); } catch (e) { err('materials-core', `${label} threw: ${e.message}`); } };

  guard('limits', () => want(MAT_LIMITS, { pdfPages: 400, perMaterial: 1500000, total: 5000000, lessonScan: 60000, toClaude: 150000, minSection: 300, chunkChars: 6000, pagesPerChunk: 10 }, 'limits'));
  const md = '# The mole\n' + 'A mole is 6.022 × 10²³ particles. '.repeat(20) + '\n\n# Molar mass\n' + 'Molar mass is the mass of one mole. '.repeat(20);
  guard('split', () => {
    const s1 = splitSections(md);
    want(s1.map(s => s.name), ['The mole', 'Molar mass'], 'markdown headings');
    want(s1.map(s => s.id), ['s0', 's1'], 'section ids');
    want(sectionText(md, s1[1]).startsWith('# Molar mass') || sectionText(md, s1[1]).startsWith('Molar mass'), true, 'sectionText');
    want(splitSections('Chapter 1 Atoms\n' + 'x '.repeat(400) + '\nChapter 2 Bonds\n' + 'y '.repeat(400)).map(s => s.name), ['Chapter 1 Atoms', 'Chapter 2 Bonds'], 'chapter headings');
    want(splitSections('# A\nshort\n# B\n' + 'z '.repeat(400)).length, 1, 'tiny section merges');
    const plain = ('Lorem ipsum dolor sit amet consectetur. '.repeat(30) + '\n\n').repeat(12);
    const s2 = splitSections(plain);
    want(s2.length >= 2 && s2.every(s => s.end - s.start <= 7500) && s2[0].name === 'Part 1', true, 'plain chunks');
    want(splitSections('a'.repeat(30000), { pageStarts: Array.from({ length: 25 }, (_, i) => i * 1200) })[0].name, 'Pages 1–10', 'page chunks');
    want(splitSections(md, { outline: [{ title: 'Whole thing', offset: 0 }, { title: 'Second', offset: md.indexOf('# Molar') }] }).map(s => s.name), ['Whole thing', 'Second'], 'outline wins');
    const cov = splitSections(md);
    want(cov[0].start === 0 && cov[cov.length - 1].end === md.length && cov.every((s, i) => !i || s.start === cov[i - 1].end), true, 'full coverage');
    // Title Case lines followed by a long line, duplicate names, the Introduction rule
    const tc = 'Some opening words that set the scene for the reader. '.repeat(7) + '\nCell Structure\n' + 'Cells have a membrane, cytoplasm and genetic material inside them. '.repeat(6) + '\nCell Structure\n' + 'Plant cells also have a cell wall and chloroplasts for photosynthesis. '.repeat(6);
    want(splitSections(tc).map(s => s.name), ['Introduction', 'Cell Structure', 'Cell Structure (2)'], 'title case, intro, duplicates');
    want(splitSections('').length, 0, 'empty text');
    want(splitSections('# A\n' + 'w '.repeat(200)).length, 1, 'single heading');
    const many = Array.from({ length: 200 }, (_, i) => `# Heading ${i}\n` + 'v '.repeat(200)).join('\n');
    want(splitSections(many).length <= 150, true, 'cap at 150');
  });
  guard('quotes', () => {
    const pdfish = 'The limiting re-\nagent is the reactant that runs out ﬁrst. It “limits” how  much product forms.';
    want(quoteFound('the limiting reagent is the reactant that runs out first', pdfish), true, 'pdf quirks');
    want(quoteFound('It "limits" how much product forms', pdfish), true, 'curly quotes');
    want(quoteFound('The limiting reagent … runs out first', pdfish), true, 'ellipsis in order');
    want(quoteFound('runs out first … The limiting reagent', pdfish), false, 'ellipsis out of order');
    want(quoteFound('the', pdfish), false, 'too short');
    want(quoteFound('The limiting reagent is always oxygen in every reaction', pdfish), false, 'invented');
    want(quoteFound('', pdfish), false, 'empty quote');
    want(numbersIn('2.5 mol of H₂ and 1,000 g at −3 °C'), [2.5, 2, 1000, -3], 'numbersIn');
  });
  // The basic engine and the Claude output cleaners.
  const FIX = `# The mole
A mole is the amount of substance that contains 6.022 × 10²³ particles.
Avogadro’s number is the number of particles in one mole of a substance.
Particles: the atoms, molecules or ions that a substance is made of.
**Amount of substance** means the number of moles, written with the symbol n.
Chemists count particles in moles because atoms are far too small to count one by one.

# Molar mass
Molar mass is the mass of one mole of a substance, in grams per mole.
Relative atomic mass: the average mass of an atom of an element compared with carbon-12.
The formula n = m / M links moles, mass and molar mass.
A balanced equation is a chemical equation with the same number of each atom on both sides.
To find the molar mass of water, add the masses of two hydrogen atoms and one oxygen atom to get 18 g/mol.`;
  const firstSentenceOf = t => t.replace(/^#.*\n/, '').match(/^.*?[.!?](\s|$)/)[0].trim();
  guard('basic engine', () => {
    const { keyTerms, basicCards, basicTest, basicSummary, basicAsk, cleanClaudeCards, cleanClaudeQuestions, cleanClaudeSummary, calcOK, hintLeaks, TOO_LITTLE, gradeLocal } = M;
    want(TOO_LITTLE, 'Your notes don’t have enough clear definitions or key sentences for this. Tip: add the glossary or definitions section, or notes written as “term: meaning”.', 'TOO_LITTLE text');
    const parts = splitSections(FIX).map(s => ({ name: s.name, text: sectionText(FIX, s) }));
    want(parts.map(p => p.name), ['The mole', 'Molar mass'], 'fixture sections');
    const all = parts.map(p => p.text).join('\n\n');
    const kt = keyTerms(all);
    want(kt.filter(t => t.def).length >= 6, true, 'six definitions found');
    const bc = basicCards(parts, { n: 8, style: 'mix' });
    want(bc.items.length >= 4 && bc.items.length <= 8, true, 'basic card count');
    want(bc.items.every(c => quoteFound(c.quote, all) && parts.some(p => p.name === c.c) && c.src === 'basic'), true, 'cards quote the notes');
    for (const style of ['term', 'qa', 'blank']) want(basicCards(parts, { n: 6, style }).items.length >= 4, true, `cards style ${style}`);
    const bt = basicTest(parts, { n: 6, types: ['mcq', 'tf', 'short', 'num'], difficulty: 'mixed', weak: [] });
    want(bt.unsupported.sort(), ['num', 'tf'], 'unsupported types');
    want(bt.items.length >= 4 && bt.items.every(q => quoteFound(q.quote, all) && (q.type === 'mcq' || q.type === 'short')), true, 'test items quote the notes');
    for (const q of bt.items) {
      if (q.type === 'mcq') { want(new Set(q.o).size === 4 && q.a >= 0 && q.a < 4, true, 'mcq options'); want(gradeLocal(q, q.o[(q.a + 1) % 4]).correct, false, 'wrong option fails'); }
      want(gradeLocal(q, q.type === 'mcq' ? q.o[q.a] : q.a).correct, true, 'model answer passes: ' + q.q);
      want(gradeLocal(q, 'idk').correct, false, 'idk fails');
      want(hintLeaks(q), false, 'basic hint leak');
    }
    want(basicTest(parts, { n: 4, types: ['mcq', 'short'], difficulty: 'mixed', weak: [parts[1].name] }).items[0].c, parts[1].name, 'weak sections first');
    want(basicTest(parts, { n: 4, types: ['mcq', 'short'], difficulty: 'mixed', weak: [parts[1].name, parts[0].name] }).items[0].c, parts[1].name, 'most-missed section first');
    want(basicTest(parts, { n: 4, types: ['mcq', 'short'], difficulty: 'mixed', weak: [parts[0].name, parts[1].name] }).items[0].c, parts[0].name, 'weak order kept');
    const story = [{ name: 'Part 1', text: 'We went to the beach. It was sunny and we swam. Then we ate lunch and went home. ' }];
    const bs = basicSummary(parts, { length: 'short', format: 'both' });
    want(bs.blocks.length === 2 && bs.blocks.every(b => b.bullets.length && b.bullets.every(x => quoteFound(x.quote, all))), true, 'summary quotes');
    want(bs.blocks.reduce((s, b) => s + b.bullets.length, 0) <= 8, true, 'short summary size');
    want(bs.terms.length >= 4, true, 'summary terms');
    const ordered = bs.blocks.every(b => { const p = parts.find(x => x.name === b.section); const at = b.bullets.map(x => p.text.indexOf(x.text)); return at.every((v, i) => v >= 0 && (!i || v > at[i - 1])); });
    want(ordered, true, 'summary keeps source order');
    want(basicAsk(parts, 'what does molar mass mean').text.includes(parts[1].name), true, 'ask names section');
    want(basicAsk(parts, 'zebra migration patterns').hits, 0, 'ask no match');
    want(basicAsk(parts, 'zebra migration patterns').text.startsWith('I couldn’t find that in your notes.'), true, 'ask no match text');
    const { hasUnits, basicChat } = M;
    want([hasUnits('a 36 g sample'), hasUnits('18 g/mol'), hasUnits('3.5 m/s'), hasUnits('In 1914 the war began'), hasUnits('3 more people'), hasUnits('2 sections')], [true, true, true, false, false, false], 'hasUnits');
    want(basicChat(parts, 'Explain this section', 'explain').startsWith('From your notes (' + parts[0].name + ')'), true, 'chat explain');
    want(basicChat(parts, 'What are the key terms?', 'terms').startsWith('Key terms from your notes:'), true, 'chat terms');
    want(basicChat(parts, 'Quiz me on this', 'quiz').startsWith('Try this one from **'), true, 'chat quiz');
    want(basicChat([{ name: 'Ex', text: 'Molar mass links grams and moles. For example, 36 g of water is 2 mol because water has a molar mass of 18 g/mol.' }], 'Give me an example', 'example').startsWith('From your notes (Ex)'), true, 'chat example');
    want(basicChat(story, 'Give me an example', 'example').startsWith('I couldn’t find an example'), true, 'chat no example');
    want(basicChat(parts, 'what does molar mass mean').includes(parts[1].name), true, 'chat falls back to ask');
    want(basicChat([], 'anything').includes('isn’t on this device'), true, 'chat with no text');
    want(basicCards(story, { n: 8, style: 'mix' }).items.length, 0, 'story gives no cards');
    want(basicCards(story, { n: 8, style: 'mix' }).note, TOO_LITTLE, 'story note');
    want(basicTest([{ name: 'N', text: '1 2 3 4 5 6 7 8 9 10' }], { n: 5, types: ['mcq'], difficulty: 'mixed', weak: [] }).note, TOO_LITTLE, 'numbers note');
    // Review fix: blanks match whole words, and a longer story still gets the tip
    want(M.blankOut('The fishing boats were already leaving the harbour.', 'boat'), null, 'blank needs a whole word');
    want(M.blankOut('A boat is a small vessel.', 'boat'), 'A _____ is a small vessel.', 'blank whole word');
    want(M.blankOut('Molar mass is the mass of one mole.', 'mole'), 'Molar mass is the mass of one _____.', 'blank skips word inside a word');
    const story150 = [{ name: 'Part 1', text: 'Maria lived by the harbour with her grandfather. Every morning Maria walked down to the harbour to watch the old boat come in. The old boat was painted blue and smelled of salt. Her grandfather had fixed the old boat many times. One day the fishing boats were already leaving when Maria arrived at the harbour. She ran along the wall and waved. Her grandfather waved back from the old boat and laughed. That evening they ate fish on the steps by the harbour and Maria asked him to teach her to sail. He said she could start on Saturday if the weather was calm. Maria could not sleep that night. She thought about the old boat and the harbour and the sea beyond the wall, and she smiled.' }];
    want(basicCards(story150, { n: 8, style: 'mix' }).note, TOO_LITTLE, 'longer story gets the tip');
    want(basicTest(story150, { n: 5, types: ['mcq', 'short'], difficulty: 'mixed', weak: [] }).note, TOO_LITTLE, 'longer story test gets the tip');
    const shorts = basicTest(parts, { n: 12, types: ['short'], difficulty: 'mixed', weak: [] }).items.filter(q => q.type === 'short');
    want(shorts.length >= 2, true, 'short items made');
    for (const q of shorts) {
      want(gradeLocal(q, q.a.toUpperCase() + '.').correct, true, 'blank answer passes: ' + q.a);
      want(gradeLocal(q, 'the ' + q.a).correct, true, 'blank answer with "the" passes: ' + q.a);
      want(gradeLocal(q, 'xyz' + q.a + 'xyz').correct, false, 'longer word fails: ' + q.a);
      want(gradeLocal(q, 'it is not ' + q.a + ', it is a gram').correct, false, 'sentence around the answer fails: ' + q.a);
      want(q.kw[0].some(k => /[^s]ss$/.test(k) && !/ss$/.test(q.a.toLowerCase())), false, 'no doubled plural: ' + q.kw[0]);
    }
    want(gradeLocal({ type: 'short', whole: true, kw: [['mole', 'moles']], need: 1 }, 'molecule').correct, false, 'mole is not molecule');
    // Deferred minors
    want(calcOK('How many moles of CO2 are in 22 g of CO2 (44 g/mol)?', '22 / 44 = 0.5 mol of CO2', 0.5), true, 'working may end with a formula');
    want(calcOK('A car travels 100 m in 8 s. What is its speed?', '100 / 8 = 12.5 m/s (3 s.f.)', 12.5), true, 'working may end with a note');
    want(calcOK('A car travels 100 m in 8 s. What is its speed?', '100 / 8 = 12.5 m/s (3 s.f.)', 13), false, 'wrong answer still fails');
    want(Math.abs(M.parseNum('6.022 × 10²³') - 6.022e23) < 1e18, true, 'superscript power');
    want(Math.abs(M.parseNum('1.5 × 10⁻³') - 0.0015) < 1e-9, true, 'negative superscript power');
    want(gradeLocal({ type: 'num', a: 6.022e23, tol: 0.01 }, '6.022 × 10²³').correct, true, 'superscript answer marked right');
    want(cleanClaudeQuestions({ questions: [{ type: 'num', level: 'core', section: parts[0].name, question: 'How many moles in 36 g of water (18 g/mol)?', answer: 2, unit: '', working: '36 / 18 = 2', quote: firstSentenceOf(parts[0].text), why: 'w' }] }, parts).items.length, 0, 'calculation needs a unit');
    const ts = cleanClaudeSummary({ blocks: [], terms: [{ term: 'Molar mass', def: 'The mass of one mole of a substance, in grams per mole', section: parts[1].name }, { term: 'Mole', def: 'A unit of electric current named after a French physicist', section: parts[0].name }] }, parts);
    want(ts.terms.map(t => t.term), ['Molar mass'], 'key term meaning must come from the notes');
    const bq = M.basicQuiz(parts);
    want(!!bq.item && bq.text.startsWith('Try this one from **') && !/answer is/i.test(bq.text), true, 'quiz hides the answer');
    const right = bq.item.type === 'mcq' ? 'ABCDEF'[bq.item.a] : bq.item.a;
    want(M.basicQuizCheck(bq.item, right).startsWith('Right'), true, 'quiz checks a right answer');
    want(M.basicQuizCheck(bq.item, 'zzzz').startsWith('Not quite'), true, 'quiz checks a wrong answer');
    want(M.basicQuizCheck({ type: 'mcq', o: ['Alpha', 'Beta', 'Gamma', 'Delta'], a: 2, c: 'S', quote: 'q' }, 'c').startsWith('Right'), true, 'quiz takes a letter');
    want(M.basicQuizCheck({ type: 'mcq', o: ['Alpha', 'Beta', 'Gamma', 'Delta'], a: 2, c: 'S', quote: 'q' }, 'gamma').startsWith('Right'), true, 'quiz takes the option text');
    const real = firstSentenceOf(parts[0].text);
    const cc = cleanClaudeCards({ cards: [
      { front: 'A', back: 'B', section: parts[0].name, quote: real },
      { front: 'C', back: 'D', section: 'Nope', quote: real },
      { front: 'E', back: 'F', section: parts[0].name, quote: 'This sentence appears nowhere in the notes at all' }] }, parts);
    want([cc.items.length, cc.dropped, cc.items[1].c, cc.items[0].src], [2, 1, parts[0].name, 'live'], 'clean cards');
    want(cleanClaudeCards(null, parts).items.length, 0, 'clean cards survives junk');
    const cq = cleanClaudeQuestions({ questions: [
      { type: 'tf', level: 'intro', section: parts[0].name, question: 'Q', answer: false, quote: real, why: 'w' },
      { type: 'mcq', level: 'core', section: parts[0].name, question: 'Q', options: ['a', 'b'], answer: 5, quote: real, why: 'w' },
      { type: 'num', level: 'core', section: parts[0].name, question: 'How many moles in 36 g of water (18 g/mol)?', answer: 2, unit: 'mol', working: '36 / 18 = 2', quote: real, why: 'w' },
      { type: 'num', level: 'core', section: parts[0].name, question: 'How many moles in 36 g of water (18 g/mol)?', answer: 3, unit: 'mol', working: '54 / 18 = 3', quote: real, why: 'w' }] }, parts);
    want([cq.items.length, cq.dropped], [2, 2], 'clean questions counts');
    want([cq.items[0].type, cq.items[0].tf, cq.items[0].o, cq.items[0].a], ['mcq', true, ['True', 'False'], 1], 'tf becomes mcq');
    want(gradeLocal(cq.items[1], '2 mol').correct && !gradeLocal(cq.items[1], '3').correct, true, 'num item grades');
    want([calcOK('Find n for 36 g and 18 g/mol', '36 / 18 = 2', 2), calcOK('Find n for 36 g', '10 + 5 = 15', 15)], [true, false], 'calcOK');
    want(cleanClaudeQuestions({ questions: [{ type: 'mcq', level: 'intro', section: parts[0].name, question: 'Which unit?', options: ['mole', 'gram', 'litre', 'metre'], answer: 0, hint: 'It is the mole', quote: real, why: 'w' }] }, parts).items[0].hint, '', 'leaking hint cleared');
    const sq = cleanClaudeQuestions({ questions: [{ type: 'short', level: 'core', section: parts[1].name, question: 'What is molar mass?', answer: 'The mass of one mole of a substance', keywords: [['mass'], ['one mole', '1 mole']], quote: firstSentenceOf(parts[1].text), why: 'w' }] }, parts).items[0];
    want(gradeLocal(sq, 'the mass of one mole').correct && !gradeLocal(sq, 'idk').correct, true, 'short item grades');
    const cs = cleanClaudeSummary({ blocks: [{ section: parts[0].name, bullets: [{ text: 'x', quote: real }, { text: 'y', quote: 'Made up words that are not in the notes' }] }], terms: [{ term: 'Molar mass', def: 'mass of a mole', section: parts[1].name }, { term: 'Quasar', def: 'not here', section: 'x' }] }, parts);
    want([cs.blocks[0].bullets.length, cs.terms.length, cs.dropped], [1, 1, 2], 'clean summary');
  });
  // Maya's sample material: the same checks as Claude's output, so a broken sample fails the build.
  guard('sample material', () => {
    const { gradeLocal, calcOK, hintLeaks } = M;
    const SM = SAMPLE.material;
    if (!SM) { err('sample material', 'missing SAMPLE.material'); return; }
    const smSecs = splitSections(SM.text);
    want(smSecs.map(s => s.name), ['The mole', 'Molar mass', 'Limiting reagents'], 'sample sections');
    const wc = SM.text.split(/\s+/).length;
    want(wc >= 1300 && wc <= 1800, true, `sample length (${wc} words)`);
    want([SM.id, SM.subject, SM.sets.cards.length, SM.sets.test.length], ['sample-moles', 'chemistry', 12, 8], 'sample shape');
    const names = smSecs.map(s => s.name);
    const items = [...SM.sets.cards, ...SM.sets.test, ...SM.sets.summary.blocks.flatMap(b => b.bullets)];
    for (const it of items) {
      if (!quoteFound(it.quote, SM.text)) err('sample material', 'quote not found: ' + it.quote);
      const qw = it.quote.split(/\s+/).length; if (qw < 4 || qw > 40) err('sample material', 'quote length: ' + it.quote);
    }
    for (const c of SM.sets.cards) if (!c.f || !c.b || !names.includes(c.c) || c.src !== 'sample') err('sample material', 'card: ' + c.f);
    for (const b of SM.sets.summary.blocks) if (!names.includes(b.section)) err('sample material', 'summary section ' + b.section);
    if (SM.sets.summary.terms.length < 4) err('sample material', 'summary needs 4+ terms');
    const sec = n => sectionText(SM.text, smSecs.find(s => s.name === n));
    SM.sets.test.forEach((q, i) => {
      const lbl = `sample q${i}`;
      if (!names.includes(q.c) || !quoteFound(q.quote, sec(q.c))) err(lbl, 'section or quote not in that section');
      if (!q.why || q.src !== 'sample' || !['intro', 'core', 'challenge'].includes(q.level)) err(lbl, 'why, src or level');
      if (q.type === 'mcq' && !(q.a >= 0 && q.a < q.o.length && new Set(q.o).size === q.o.length)) err(lbl, 'mcq');
      if (q.tf && JSON.stringify(q.o) !== '["True","False"]') err(lbl, 'tf options');
      if (q.type === 'num' && !(typeof q.a === 'number' && calcOK(q.q, q.working || '', q.a))) err(lbl, 'num working');
      if (q.type === 'short' && !(Array.isArray(q.kw) && q.kw.length)) err(lbl, 'short keywords');
      const model = q.type === 'mcq' ? q.o[q.a] : q.type === 'num' ? String(q.a) + (q.unit ? ' ' + q.unit : '') : q.a;
      if (!gradeLocal(q, model).correct) err(lbl, 'model answer fails: ' + model);
      if (q.type === 'mcq' && gradeLocal(q, q.o[(q.a + 1) % q.o.length]).correct) err(lbl, 'wrong option passes');
      if (q.type === 'num' && gradeLocal(q, String(q.a + Math.max(1, Math.abs(q.a)))).correct) err(lbl, 'wrong number passes');
      if (q.type === 'short') for (const w of ['I don\'t know', 'idk', 'because']) if (gradeLocal(q, w).correct) err(lbl, `"${w}" passes`);
      if (hintLeaks(q)) err(lbl, 'hint gives the answer away');
    });
    want(['mcq', 'short', 'num'].every(t => SM.sets.test.some(q => q.type === t)) && SM.sets.test.filter(q => q.tf).length === 1 && SM.sets.test.filter(q => q.type === 'num').length === 2 && SM.sets.test.filter(q => q.type === 'short').length === 2, true, 'sample question mix');
    const H = SM.history;
    want([H.test.answers.length, H.test.answers.filter(a => a[1]).length], [8, 5], 'sample history score');
    want(H.test.answers.every(a => SM.sets.test[a[0]]) && H.test.answers.filter(a => !a[1]).map(a => SM.sets.test[a[0]].c).sort(), ['Limiting reagents', 'Limiting reagents', 'Molar mass'], 'sample history mistakes');
    want(H.test.answers.filter(a => !a[1]).every(a => a[2]), true, 'sample wrong answers have a given answer');
    want([H.flash.known, H.flash.total], [8, 12], 'sample flash');
  });
})();

// All app files share one script, so a top-level name declared twice would stop the whole page.
const JS_FILES = ['grade.js', 'materials-core.js', 'app-core.js', 'a11y.js', 'app-views.js', 'materials-ai.js', 'app-materials.js', 'app-study.js'];
// A missing source file would leave a page that loads but breaks, so it fails the build.
for (const f of JS_FILES) if (!fs.existsSync(src(f))) err('bundle', `src/${f} is missing`);
const declared = {};
for (const f of JS_FILES.filter(f => fs.existsSync(src(f)))) for (const m of fs.readFileSync(src(f), 'utf8').matchAll(/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)) (declared[m[1]] ||= []).push(f);
for (const [name, files] of Object.entries(declared)) if (files.length > 1) err('bundle', `${name} is declared in ${files.join(' and ')}`);

if (errs.length) { console.error('VALIDATION FAILED\n' + errs.join('\n')); process.exit(1); }

const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const js = JS_FILES.map(f => fs.readFileSync(src(f), 'utf8')).join('\n');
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
