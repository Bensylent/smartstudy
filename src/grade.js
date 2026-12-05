// Answer checking used by the demo engine (and as a fallback for the live engine).
const norm = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const SUP_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function parseNum(s) {
  const t = String(s || '').replace(/[−–—]/g, '-')
    .replace(/10\s*([⁻⁺]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, sign, d) => '10^' + (sign === '⁻' ? '-' : '') + [...d].map(c => SUP_DIGITS.indexOf(c)).join('')).replace(/(\d),(\d{3})/g, '$1$2').replace(/\s*[x×*]\s*10\s*\^\s*(-?\d+)/i, 'e$1');
  const m = t.match(/-?\d*\.?\d+(?:e-?\d+)?/i);
  return m ? parseFloat(m[0]) : null;
}
function gradeLocal(q, given) {
  if (q.type === 'mcq') return { correct: given === (q.key ?? q.o[q.a]), by: 'auto' };
  if (q.type === 'num') {
    const x = parseNum(given);
    if (x == null) return { invalid: 'Enter a number, like 4 or −2.5.' };
    const tol = q.tolAbs ?? Math.max(Math.abs(q.a) * (q.tol ?? 0.01), 0.005);
    return { correct: Math.abs(x - q.a) <= tol + 1e-9, by: 'auto' };
  }
  const a = ' ' + norm(given).replace(/[.,;!?]/g, ' ') + ' ';
  if (a.trim().length < 3) return { correct: false, by: 'keywords' };
  // A fill-in-the-blank answer must be the missing word itself, not a sentence or a longer word that contains it.
  if (q.whole) { const g = norm(given).replace(/[.,;:!?"“”()]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(the|a|an) /, ''); return { correct: (q.kw?.[0] || []).some(k => g === String(k).toLowerCase()), by: 'keywords' }; }
  const groups = q.kw || [], need = q.need ?? groups.length;
  const hits = groups.filter(g => g.some(k => a.includes(String(k).toLowerCase()))).length;
  return { correct: groups.length ? hits >= need : false, by: 'keywords' };
}
