'use strict';

// Elige el compilador segun el lenguaje.
const { compileNative } = require('./native'),
{ pyBytecode } = require('./python'),
{ javaBytecode } = require('./java');

async function compile(req) {
  const { code, lang } = req;
  if (typeof code !== 'string' || !code.trim() || code.length > 50000) return { ok: false, error: 'Escribe codigo (maximo 50 KB).' };
  if (lang === 'python') return pyBytecode(code);
  if (lang === 'java') return javaBytecode(code);
  return compileNative(req);
}

module.exports = { compile };
