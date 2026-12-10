'use strict';

// Python -> bytecode (modulo dis) mediante py_dis.py.
const fs = require('fs'),
path = require('path'),
os = require('os'),
{ run } = require('../utils/run');

async function pyBytecode(code) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asm-'));
  try {
    fs.writeFileSync(path.join(dir, 'main.py'), code);
    const r = await run('python3', [path.join(__dirname, 'py_dis.py'), 'main.py'], dir),
      j = JSON.parse(r.out || '{}');
    if (j.error || !j.funcs) return { ok: false, error: j.error || r.err || 'Error de Python.' };
    const asm = j.funcs.flatMap(f => [{ k: 'label', t: f.name + ':' }, ...f.ins.map(x => ({ k: 'ins', t: x.text, line: x.line }))]);
    return {
      ok: true,
      warnings: '',
      asm,
      funcs: j.funcs,
      word: 0,
      end: 'little'
    };
  } catch (e) {
    return { ok: false, error: String(e) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { pyBytecode };
