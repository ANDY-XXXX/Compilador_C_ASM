'use strict';

// Binario y decodificacion de campos de instruccion (RISC-V, MIPS, ARM).
const cut = (b, sp) => {
  let p = 0;
  return sp.map(([n, w, k]) => {
    const x = b.slice(p, p + w);
    p += w;
    return { n, b: x, k };
  });
};
const RV = {
  '0110011': 'R',
  '0111011': 'R',
  '0010011': 'I',
  '0011011': 'I',
  '0000011': 'I',
  '1100111': 'I',
  '1110011': 'I',
  '0100011': 'S',
  '1100011': 'B',
  '0110111': 'U',
  '0010111': 'U',
  '1101111': 'J'
};
const RS = {
  R: [['funct7', 7, 'fn'], ['rs2', 5, 'reg'], ['rs1', 5, 'reg'], ['funct3', 3, 'fn'], ['rd', 5, 'reg']],
  I: [['imm[11:0]', 12, 'imm'], ['rs1', 5, 'reg'], ['funct3', 3, 'fn'], ['rd', 5, 'reg']],
  S: [['imm[11:5]', 7, 'imm'], ['rs2', 5, 'reg'], ['rs1', 5, 'reg'], ['funct3', 3, 'fn'], ['imm[4:0]', 5, 'imm']],
  B: [['imm[12|10:5]', 7, 'imm'], ['rs2', 5, 'reg'], ['rs1', 5, 'reg'], ['funct3', 3, 'fn'], ['imm[4:1|11]', 5, 'imm']],
  U: [['imm[31:12]', 20, 'imm'], ['rd', 5, 'reg']],
  J: [['imm[20|10:1|11|19:12]', 20, 'imm'], ['rd', 5, 'reg']]
};
const DEC = {
  riscv: b => {
    const f = RS[RV[b.slice(25)]];
    return f ? cut(b, [...f, ['opcode', 7, 'op']]) : null;
  },
  mips: b => {
    const o = b.slice(0, 6),
      op = ['opcode', 6, 'op'];
    if (o === '000000') return cut(b, [op, ['rs', 5, 'reg'], ['rt', 5, 'reg'], ['rd', 5, 'reg'], ['shamt', 5, 'imm'], ['funct', 6, 'fn']]);
    if (o === '000010' || o === '000011') return cut(b, [op, ['target', 26, 'imm']]);
    return cut(b, [op, ['rs', 5, 'reg'], ['rt', 5, 'reg'], ['imm', 16, 'imm']]);
  },
  arm: b => {
    const c = ['cond', 4, 'fn'];
    if (b.slice(4, 7) === '101') return cut(b, [c, ['101', 3, 'op'], ['L', 1, 'fn'], ['offset', 24, 'imm']]);
    if (b.slice(4, 6) === '01') return cut(b, [c, ['01', 2, 'op'], ['I P U B W L', 6, 'fn'], ['Rn', 4, 'reg'], ['Rd', 4, 'reg'], ['offset', 12, 'imm']]);
    if (b.slice(4, 6) === '00' && !(b.slice(4, 7) === '000' && b[24] === '1' && b[27] === '1')) return cut(b, [c, ['00', 2, 'op'], ['I', 1, 'fn'], ['opcode', 4, 'op'], ['S', 1, 'fn'], ['Rn', 4, 'reg'], ['Rd', 4, 'reg'], ['operand2', 12, 'imm']]);
    return null;
  }
};
const bitsOf = h => h.replace(/./g, c => parseInt(c, 16).toString(2).padStart(4, '0'));

module.exports = { bitsOf, DEC };
