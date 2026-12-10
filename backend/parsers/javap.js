'use strict';

// Lee javap -c -l y los bytes reales del archivo .class.
function codeBlocks(buf) { // bytes de cada metodo con atributo Code, en orden
  let p = 8;
  const u2 = () => (p += 2, buf.readUInt16BE(p - 2)),
    u4 = () => (p += 4, buf.readUInt32BE(p - 4));
  const n = u2(),
    cp = [];
  for (let i = 1; i < n; i++) {
    const t = buf[p++];
    if (t === 1) {
      const l = u2();
      cp[i] = buf.toString('utf8', p, p + l);
      p += l;
    } else if (t === 5 || t === 6) {
      p += 8;
      i++;
    } else if ([7, 8, 16, 19, 20].includes(t)) p += 2;
    else if (t === 15) p += 3;
    else p += 4;
  }
  p += 6;
  p += 2 * u2();
  const res = [];
  for (let k = 0; k < 2; k++) {
    const c = u2();
    for (let i = 0; i < c; i++) {
      p += 6;
      const a = u2();
      for (let j = 0; j < a; j++) {
        const nm = cp[u2()],
          len = u4();
        if (k === 1 && nm === 'Code') {
          const l = buf.readUInt32BE(p + 4);
          res.push(buf.subarray(p + 8, p + 8 + l));
        }
        p += len;
      }
    }
  }
  return res;
}

function parseJavap(txt) {
  const ms = [];
  let m = null,
    x;
  for (const l of txt.split('\n')) {
    if (/^  \S.*;$/.test(l)) {
      m = { name: l.trim().replace(/;$/, ''), ins: [], lt: [] };
      ms.push(m);
      continue;
    }
    if (!m) continue;
    if ((x = l.match(/^\s+line (\d+): (\d+)/))) m.lt.push([+x[1], +x[2]]);
    else if ((x = l.match(/^\s+(\d+): ([a-z][a-z_0-9]*)\s*(.*)$/))) m.ins.push({ off: +x[1], t: (x[2] + ' ' + x[3]).trim() });
  }
  return ms.filter(q => q.ins.length);
}

module.exports = { codeBlocks, parseJavap };
