'use strict';

// Limpia el ensamblador de gcc -S y asocia cada instruccion a su linea de origen.
function cleanAsm(txt) {
  const L = txt.split('\n');
  let mainNo = '1';
  for (const l of L) {
    const m = l.match(/^\s*\.file\s+(\d+)\s+"([^"]*)"/);
    if (m && /main\.cp*$/.test(m[2])) {
      mainNo = m[1];
      break;
    }
  }
  const keep = [],
    refs = new Set();
  let skip = false,
    line = null;
  const DATA = /^\s+\.(string|ascii|asciz|byte|half|short|word|long|quad|dword|8byte|zero|space|float|double|value)\b/;
  for (const l of L) {
    const sec = l.match(/^\s*\.(?:section\s+([.\w]+)|(text|data|bss))/);
    if (sec) {
      skip = /^\.(debug|note|comment|eh_frame)/.test(sec[1] || '');
      continue;
    }
    const loc = l.match(/^\s*\.loc\s+(\d+)\s+(\d+)/);
    if (loc) {
      line = loc[1] === mainNo ? +loc[2] : null;
      continue;
    }
    if (skip) continue;
    const lab = l.match(/^([\w.$]+):/);
    if (lab) {
      keep.push({ k: 'label', t: lab[1] + ':', n: lab[1] });
      continue;
    }
    const isData = DATA.test(l),
      ins = l.match(/^\s+([A-Za-z][\w.]*)/);
    if (isData || ins) {
      (l.match(/\.L\w+/g) || []).forEach(x => refs.add(x));
      keep.push({
        k: isData ? 'data' : 'ins',
        t: l.trim().replace(/\t+/g, '  '),
        line: isData ? null : line
      });
    }
  }
  return keep.filter(x => x.k !== 'label' || !x.n.startsWith('.L') || refs.has(x.n));
}

module.exports = { cleanAsm };
