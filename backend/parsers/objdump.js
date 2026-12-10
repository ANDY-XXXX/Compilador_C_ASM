'use strict';

// Lee la salida de objdump -d -l: direccion, bytes, binario, texto y linea.
const { DEC, bitsOf } = require('../utils/bits');

function parseObj(txt, t) {
  const fn = [];
  let cur = null,
    line = null;
  for (const l of txt.split('\n')) {
    let m = l.match(/^[0-9a-f]+ <(.+)>:$/);
    if (m) {
      cur = { name: m[1], ins: [] };
      fn.push(cur);
      continue;
    }
    m = l.match(/main\.cp*:(\d+)/);
    if (m && !l.includes('\t')) {
      line = +m[1];
      continue;
    }
    m = l.match(/^\s*([0-9a-f]+):\t([0-9a-f]+(?: [0-9a-f]{2})*)\s*(?:\t(.*))?$/);
    if (m && cur) {
      const hex = m[2].replace(/ /g, ''),
        bits = bitsOf(hex);
      cur.ins.push({
        addr: '0x' + m[1],
        hex,
        bits,
        fields: t.word && hex.length === 8 ? (DEC[t.dec] ? DEC[t.dec](bits) : null) : null,
        text: (m[3] || '').replace(t.cm, '').trim().replace(/\t+/g, ' '),
        line
      });
    }
  }
  return fn;
}

module.exports = { parseObj };
