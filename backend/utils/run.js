'use strict';

// Ejecuta un programa externo con limite de tiempo y de salida.
const { execFile } = require('child_process');

function run(cmd, args, cwd) {
  return new Promise((res, rej) => {
    execFile(cmd, args, { cwd, timeout: 10000, maxBuffer: 8e6 }, (e, out, err) => {
      if (e && e.code === 'ENOENT') return rej(`No se encontro "${cmd}". Instalalo (ver README).`);
      if (e && e.killed) return rej('Tiempo limite excedido (10 s).');
      res({ code: e ? (e.code || 1) : 0, out, err });
    });
  });
}

module.exports = { run };
