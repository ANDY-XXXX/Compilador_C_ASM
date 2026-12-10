'use strict';

// Catalogo de arquitecturas: compilador, objdump, banderas y formato de comentarios.
// Arquitecturas: cc/od = compilador y objdump; f = flags; word = instrucciones de ancho fijo; cm = comentarios de objdump
const T = {
  x86: {
    label: 'x86-64',
    cc: 'gcc',
    od: 'objdump',
    f: ['-masm=intel'],
    odf: ['-M', 'intel'],
    word: 0,
    end: 'little',
    cm: /\s+#\s.*$/
  },
  riscv: {
    label: 'RISC-V 64',
    cc: 'riscv64-linux-gnu-gcc',
    od: 'riscv64-linux-gnu-objdump',
    f: ['-march=rv64g', '-mabi=lp64d'],
    odf: ['-M', 'numeric,no-aliases'],
    word: 1,
    end: 'little',
    cm: /\s+#\s.*$/
  },
  arm: {
    label: 'ARM 32',
    cc: 'arm-linux-gnueabihf-gcc',
    od: 'arm-linux-gnueabihf-objdump',
    f: ['-marm'],
    odf: [],
    word: 1,
    end: 'little',
    cm: /\s+@\s.*$/
  },
  mips: {
    label: 'MIPS',
    cc: 'mips-linux-gnu-gcc',
    od: 'mips-linux-gnu-objdump',
    f: ['-fno-pic', '-mno-abicalls'],
    odf: [],
    word: 1,
    end: 'big',
    cm: /\s+#\s.*$/
  }
};
T.riscv32 = {
  label: 'RISC-V 32',
  cc: 'riscv64-linux-gnu-gcc',
  od: 'riscv64-linux-gnu-objdump',
  f: ['-march=rv32g', '-mabi=ilp32d'],
  odf: ['-M', 'numeric,no-aliases'],
  word: 1,
  end: 'little',
  cm: /\s+#\s.*$/
};
T.aarch64 = {
  label: 'ARM 64 (AArch64)',
  cc: 'aarch64-linux-gnu-gcc',
  od: 'aarch64-linux-gnu-objdump',
  f: [],
  odf: [],
  word: 1,
  end: 'little',
  cm: /\s+\/\/\s.*$/
};
Object.entries(T).forEach(([k, t]) => {
  t.dec = k;
});
T.riscv32.dec = 'riscv';
const ORDER = ['x86', 'riscv', 'riscv32', 'arm', 'aarch64', 'mips'];

module.exports = Object.fromEntries(ORDER.map(k => [k, T[k]]));
