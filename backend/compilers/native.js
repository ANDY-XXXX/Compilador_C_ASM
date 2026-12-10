'use strict';

// C/C++ -> ensamblador + codigo maquina con compiladores cruzados.
const fs = require('fs'),
path = require('path'),
os = require('os');
const T = require('../config/targets'),
  { run } = require('../utils/run'),
  { cleanAsm } = require('../parsers/asm'),
  { parseObj } = require('../parsers/objdump');

async function compileNative({ code, lang, arch, opt }) {
  if (typeof code !== 'string' || !code.trim() || code.length > 50000) return { ok: false, error: 'Escribe codigo (maximo 50 KB).' };
  if (/#\s*(include_next|embed)|incbin|#\s*include\s*[<"]\s*(\/|\.\.|~)/.test(code)) return {
    ok: false,
    error: 'Construccion no permitida (include de rutas del sistema, #embed o .incbin).'
  };
  const t = T[arch];
  if (!t) return { ok: false, error: 'Arquitectura desconocida.' };
  const cpp = lang === 'cpp',
    src = 'main.' + (cpp ? 'cpp' : 'c'),
    cc = cpp ? t.cc.replace(/gcc$/, 'g++') : t.cc;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asm-'));
  try {
    fs.writeFileSync(path.join(dir, src), code);
    const base = ['-O' + (['0', '1', '2', '3', 's'].includes(opt) ? opt : '1'), '-g1', '-fno-asynchronous-unwind-tables', '-fno-ident', ...t.f];
    const s = await run(cc, [...base, '-S', src, '-o', 'main.s'], dir);
    const msg = s.err.split(dir + '/').join('');
    if (s.code) return { ok: false, error: msg || 'Error de compilacion.' };
    await run(cc, [...base, '-c', src, '-o', 'main.o'], dir);
    const d = await run(t.od, ['-d', '-w', '-l', '-z', ...t.odf, 'main.o'], dir);
    return {
      ok: true,
      warnings: msg,
      asm: cleanAsm(fs.readFileSync(path.join(dir, 'main.s'), 'utf8')),
      funcs: parseObj(d.out, t),
      word: t.word,
      end: t.end
    };
  } catch (e) {
    return { ok: false, error: String(e) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { compileNative };
