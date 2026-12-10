// Exportacion para el procesador: genera la ROM en VHDL (hex + comentario por instruccion).
let haltOn = true;

// Instrucciones que implementa TU procesador. Edita esta lista si agregan mas.
const SUPPORTED = new Set([
  'add', 'sub', 'and', 'or', 'xor', 'slt', 'sltu', 'sll', 'srl', 'sra',          // tipo R
  'addi', 'andi', 'ori', 'xori', 'slti', 'sltiu', 'slli', 'srli', 'srai',         // tipo I
  'lw', 'sw',                                                                      // carga / almacenamiento
  'beq', 'bne', 'blt', 'bge', 'bltu', 'bgeu',                                      // tipo B
]);

// "addi\tx1,x0,5" -> "addi x1, x0, 5"; en saltos el destino queda como 0xNN.
function tidy(t) {
  const m = t.replace(/\s*<[^>]*>/, '').match(/^(\S+)\s*(.*)$/);
  if (!m) return t;
  const ops = m[2].split(',').map(s => s.trim()).filter(Boolean);
  if (/^b/.test(m[1]) && ops.length && /^[0-9a-f]+$/i.test(ops[ops.length - 1])) ops[ops.length - 1] = '0x' + ops.pop();
  return m[1].padEnd(4) + ' ' + ops.join(', ');
}

// jal x0,off  ->  beq x0,x0,off : mismo salto incondicional, pero con una instruccion tipo B.
// Solo cabe si el desplazamiento esta entre -4096 y +4094 bytes. (jal con enlace, rd != x0, no se adapta.)
function jalToBeq(hex, addr) {
  const w = parseInt(hex, 16) >>> 0;
  if ((w & 0x7f) !== 0x6f || ((w >>> 7) & 0x1f) !== 0) return null;
  let off = (((w >>> 31) & 1) << 20) | (((w >>> 12) & 0xff) << 12) | (((w >>> 20) & 1) << 11) | (((w >>> 21) & 0x3ff) << 1);
  if (off & 0x100000) off -= 0x200000;
  if (off < -4096 || off > 4094) return null;
  const u = off & 0x1fff;
  const b = (((u >> 12) & 1) << 31) | (((u >> 5) & 0x3f) << 25) | (((u >> 1) & 0xf) << 8) | (((u >> 11) & 1) << 7) | 0x63;
  return { hex: (b >>> 0).toString(16).padStart(8, '0'), target: addr + off };
}

function buildVhdl(all, halt) {
  const bad = new Set();
  let count = 0, adapted = 0;
  const rows = all.map((ins, k) => {
    let hex = ins.hex, txt = tidy(ins.text), note = '';
    const addr = '0x' + (k * 4).toString(16).padStart(2, '0');

	// --- NUEVA CONDICIONAL PARA EL ÍNDICE 0 ---
	if (k === 0) {
		// Ejemplo: forzar "addi x2, x0, 1024" (sp = 1024, común para inicializar el stack pointer)
		// 0x400 (imm=1024) | 00000 (rs1=x0) | 000 (funct3=addi) | 00010 (rd=x2) | 0010011 (opcode=addi)
		hex = '40000113'; 
		txt = 'addi x2, x0, 1024';
		note = '   (inmediato forzado a 1024)';
		adapted++;
	} 
	// --- RESTO DE TUS CONDICIONALES ---
	else if (halt && ins.text.replace(/\s/g, '') === 'jalrx0,0(x1)') {
		hex = '00000063'; txt = 'beq  x0, x0, ' + addr; note = '   (ret -> HALT)'; adapted++;
	} else if (halt && ins.hex.length === 8) {
		const j = jalToBeq(ins.hex, k * 4);
		if (j) {
		hex = j.hex; txt = 'beq  x0, x0, 0x' + j.target.toString(16).padStart(2, '0');
		note = '   (jal -> beq)'; adapted++;
		}
	}

    if (halt && ins.text.replace(/\s/g, '') === 'jalrx0,0(x1)') {      // ret -> HALT (salta a si mismo)
      hex = '00000063'; txt = 'beq  x0, x0, ' + addr; note = '   (ret -> HALT)'; adapted++;
    } else if (halt && ins.hex.length === 8) {
      const j = jalToBeq(ins.hex, k * 4);                               // jal x0 -> beq x0,x0
      if (j) {
        hex = j.hex; txt = 'beq  x0, x0, 0x' + j.target.toString(16).padStart(2, '0');
        note = '   (jal -> beq)'; adapted++;
      }
    }
    if (hex.length !== 8 || !SUPPORTED.has(txt.split(/\s+/)[0])) {
      bad.add(hex.length === 8 ? txt.split(/\s+/)[0] : 'comprimida'); count++;
      note += '   <-- NO SOPORTADA por el procesador';
    }
    return `        ${String(k).padStart(2)} => x"${hex}",  -- ${addr}: ${txt}${note}`;
  });
  const depth = Math.max(64, 2 ** Math.ceil(Math.log2(Math.max(all.length, 1))));
  const hi = Math.log2(depth) + 1;
  const text = `library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity MemoriaPrograma is
    port (
        addr  : in  std_logic_vector(31 downto 0);
        instr : out std_logic_vector(31 downto 0)
    );
end entity MemoriaPrograma;

architecture behavioral of MemoriaPrograma is
    type rom_t is array (0 to ${depth - 1}) of std_logic_vector(31 downto 0);
    constant programa : rom_t := (
${rows.join('\n')}
        others => x"00000000"
    );
begin
    instr <= programa(to_integer(unsigned(addr(${hi} downto 2))));
end architecture behavioral;
`;
  return { text, bad: [...bad], count, adapted };
}

function vhdPanel(all) {
  const lang = $('#lang').value;
  if (!/^riscv/.test($('#arch').value) || lang === 'python' || lang === 'java')
    return '<div class="empty">Esta vista es para el procesador RISC-V: elige <b>RISC-V 32</b> como destino.</div>';
  const v = buildVhdl(all, haltOn);
  const warn = v.bad.length
    ? `<div class="warn">⚠ ${v.count} instrucciones fuera del conjunto del procesador (${v.bad.join(', ')}). Estan marcadas como NO SOPORTADA.</div>`
    : '<div class="ok">✓ Todas las instrucciones estan soportadas por el procesador.</div>';
  const info = v.adapted ? `<div class="ok">↻ ${v.adapted} instrucciones adaptadas automaticamente (marcadas en el archivo).</div>` : '';
  const body = v.text.split('\n').map(l => {
    const e = esc(l).replace(/(--.*)$/, '<span class="cm">$1</span>');
    return /NO SOPORTADA/.test(l) ? `<span class="bad">${e}</span>` : e;
  }).join('\n');
  return `<div class="r vb"><label><input type="checkbox" id="halt" ${haltOn ? 'checked' : ''}> Adaptar para el procesador (<code>jal</code> a <code>beq</code>, <code>ret</code> a HALT)</label><button id="cp">Copiar</button><button id="dv">Descargar .vhd</button></div>${info}${warn}<pre class="vh">${body}</pre>`;
}

function vhdBind(all) {
  const h = $('#halt');
  if (!h) return;
  h.onchange = () => { haltOn = h.checked; render(); };
  const t = buildVhdl(all, haltOn).text;
  $('#cp').onclick = e => { navigator.clipboard.writeText(t); e.target.textContent = 'Copiado ✓'; };
  $('#dv').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t])); a.download = 'MemoriaPrograma.vhd'; a.click(); };
}
