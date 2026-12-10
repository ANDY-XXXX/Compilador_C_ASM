'use strict';

// Java -> bytecode JVM (javac + javap + lectura del .class).
const fs = require('fs'),
path = require('path'),
os = require('os'),
{ run } = require('../utils/run');
const { codeBlocks, parseJavap } = require('../parsers/javap'),
  { bitsOf } = require('../utils/bits');

async function javaBytecode(code) {
  const nm = (code.match(/public\s+(?:final\s+|abstract\s+)*class\s+(\w+)/) || code.match(/\bclass\s+(\w+)/) || [])[1] || 'Main';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asm-'));
  try {
    fs.writeFileSync(path.join(dir, nm + '.java'), code);
    const c = await run('javac', ['-g', '-proc:none', '-d', 'out', nm + '.java'], dir);
    if (c.code) return {
      ok: false,
      error: c.err.split(dir + '/').join('') || 'Error de compilacion.'
    };
    const funcs = [],
      asm = [];
    for (const f of fs.readdirSync(path.join(dir, 'out')).filter(q => q.endsWith('.class')).sort()) {
      const fp = path.join('out', f),
        blocks = codeBlocks(fs.readFileSync(path.join(dir, fp)));
      parseJavap((await run('javap', ['-c', '-l', '-p', fp], dir)).out).forEach((m, i) => {
        const buf = blocks[i] || Buffer.alloc(0),
          name = f.replace('.class', '') + '.' + m.name;
        const ins = m.ins.map((x, j) => {
          const end = j + 1 < m.ins.length ? m.ins[j + 1].off : buf.length,
            hex = buf.subarray(x.off, end).toString('hex');
          const ln = m.lt.filter(e => e[1] <= x.off).sort((p, q) => q[1] - p[1])[0];
          return {
            addr: '0x' + x.off.toString(16),
            hex,
            bits: bitsOf(hex),
            text: x.t,
            line: ln ? ln[0] : null,
            fields: null
          };
        });
        funcs.push({ name, ins });
        asm.push({ k: 'label', t: name + ':' }, ...ins.map(x => ({ k: 'ins', t: x.text, line: x.line })));
      });
    }
    return { ok: true, warnings: '', asm, funcs, word: 0, end: 'big' };
  } catch (e) {
    return { ok: false, error: String(e) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { javaBytecode };
