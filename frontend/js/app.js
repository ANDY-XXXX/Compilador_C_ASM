// const HINT = {
//   asm: 'Ensamblador: las instrucciones del procesador escritas en texto. Cada linea hace algo pequeno (sumar, mover un dato, saltar).',
//   mc: 'Codigo maquina: esas mismas instrucciones como numeros. Pasa el cursor sobre los colores para ver que significa cada parte.',
//   bin: 'Binario: lo que de verdad se guarda en memoria, en ceros y unos. Los 1 van en naranja y los 0 en azul.',
//   vhd: 'Procesador: el mismo programa como memoria ROM en VHDL, con el hexadecimal y un comentario por instruccion. Lo que el procesador no soporta se marca.'
// };
const $ = s => document.querySelector(s),
  esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const C = {
  'Suma': 'int suma(int a, int b) {\n    return a + b;\n}\n',
  'Factorial': 'int fact(int n) {\n    int r = 1;\n    for (int i = 2; i <= n; i++)\n        r *= i;\n    return r;\n}\n',
  'Maximo de un arreglo': 'int maximo(int *v, int n) {\n    int m = v[0];\n    for (int i = 1; i < n; i++)\n        if (v[i] > m) m = v[i];\n    return m;\n}\n'
};
const EX = {
  c: C,
  cpp: C,
  python: {
    'Factorial': 'def fact(n):\n    r = 1\n    for i in range(2, n + 1):\n        r *= i\n    return r\n',
    'Suma': 'def suma(a, b):\n    return a + b\n'
  },
  java: {
    'Suma': 'public class Main {\n    static int suma(int a, int b) {\n        return a + b;\n    }\n}\n',
    'Factorial': 'public class Main {\n    static int fact(int n) {\n        int r = 1;\n        for (int i = 2; i <= n; i++) r *= i;\n        return r;\n    }\n}\n'
  }
};
let data = null,
  tab = 'asm',
  cur = null,
  timer;
const src = $('#src');

function fillEx() {
  const l = $('#lang').value,
    e = EX[l] || EX.c,
    k = Object.keys(e);
  $('#ex').innerHTML = k.map(x => `<option>${x}</option>`).join('');
  src.value = e[k[0]];
  $('#arch').hidden = $('#opt').hidden = l === 'python' || l === 'java';
  gut();
}
const gut = () => {
  $('#gut').textContent = src.value.split('\n').map((_, i) => i + 1).join('\n')
};
const fb = i => i.fields ? i.fields.map(f => `<span class="f-${f.k}" title="${f.n} = ${parseInt(f.b,2)}">${f.b}</span>`).join(' ') : grp(i.bits);
const grp = b => b.match(/.{1,8}/g).join(' ').replace(/[01]/g, c => c === '1' ? '<b>1</b>' : '<i>0</i>');

function render() {
  const o = $('#out'),
    st = $('#st');
  st.textContent = '';
//   $('#hint').textContent = HINT[tab];
  if (!data) return;
  if (!data.ok) {
    o.innerHTML = `<pre class="err">${esc(data.error)}</pre>`;
    return;
  }
  const all = data.funcs.flatMap(f => f.ins),
    n = all.reduce((a, i) => a + i.hex.length / 2, 0);
  st.textContent = `${all.length} instrucciones - ${n} bytes` + (data.warnings ? ' - con avisos del compilador' : '');
  let h = '';
  if (tab === 'asm') h = data.asm.map(x => `<div class="r ${x.k==='label'?'lb':x.k==='data'?'dt':''}" data-l="${x.line??''}"><span class="n">${x.line??''}</span>${esc(x.t)}</div>`).join('');
  else if (tab === 'mc') h = (all.some(i => i.fields) ? '<div class="r lg"><span class="f-op">opcode</span><span class="f-reg">registros</span><span class="f-fn">funciones</span><span class="f-imm">inmediatos</span></div>' : '') + data.funcs.filter(f => f.ins.length).map(f => `<h3>${esc(f.name)}</h3><table><tr><th>Direccion<th>Hex<th>Binario<th>Instruccion</tr>` + f.ins.map(i => `<tr data-l="${i.line??''}"><td>${i.addr}<td class="h">${i.hex}<td class="b">${fb(i)}<td>${esc(i.text)}</tr>`).join('') + '</table>').join('');
  else if (tab === 'vhd') h = vhdPanel(all);
  else h = `<div class="r"><button id="dl">Descargar .bin</button></div><pre style="margin:10px 16px" class="b">${all.map(i=>`<span data-l="${i.line??''}">${i.addr}  ${grp(i.bits)}</span>`).join('\n')}</pre>`;
  o.innerHTML = h || '<div class="empty">Sin resultado.</div>';
  if (tab === 'vhd') vhdBind(all);
  const d = $('#dl');
  if (d) d.onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes(all)]));
    a.download = 'salida.bin';
    a.click();
  };
  mark();
}

function bytes(all) {
  const out = [];
  for (const i of all) {
    const h = i.hex.match(/../g);
    if (data.word && data.end === 'little') h.reverse();
    h.forEach(x => out.push(parseInt(x, 16)));
  }
  return new Uint8Array(out);
}

function mark() {
  document.querySelectorAll('#out .hl').forEach(e => e.classList.remove('hl'));
  if (cur) document.querySelectorAll(`#out [data-l="${cur}"]`).forEach(e => e.classList.add('hl'));
}

async function go() {
  const b = $('#go');
  b.disabled = true;
  try {
    data = await(await fetch((window.API_URL || '') + '/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: src.value,
        lang: $('#lang').value,
        arch: $('#arch').value,
        opt: $('#opt').value
      })
    })).json();
  } catch (e) {
    data = { ok: false, error: 'No se pudo contactar al servidor: ' + e }
  }
  b.disabled = false;
  render();
}
const line = () => {
  cur = src.value.slice(0, src.selectionStart).split('\n').length;
  mark();
};
src.addEventListener('input', () => {
  gut();
  clearTimeout(timer);
  timer = setTimeout(go, 700);
});
src.addEventListener('scroll', () => { $('#gut').scrollTop = src.scrollTop });
['keyup', 'click'].forEach(e => src.addEventListener(e, line));
src.addEventListener('keydown', e => {
  if (e.ctrlKey && e.key === 'Enter') {
    e.preventDefault();
    go();
  }
  if (e.key === 'Tab') {
    e.preventDefault();
    document.execCommand('insertText', false, '    ');
  }
});
$('#go').onclick = go;
['arch', 'opt'].forEach(i => $('#' + i).onchange = go);
$('#lang').onchange = () => {
  fillEx();
  go();
};
$('#ex').onchange = e => {
  src.value = (EX[$('#lang').value] || EX.c)[e.target.value];
  gut();
  go();
};
$('#th').onclick = () => {
  const d = document.documentElement;
  d.dataset.theme = d.dataset.theme === 'light' ? '' : 'light';
};
$('#tabs').onclick = e => {
  if (!e.target.dataset.t) return;
  tab = e.target.dataset.t;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b === e.target));
  render();
};
fetch((window.API_URL || '') + '/api/targets').then(r => r.json()).then(t => {
  $('#arch').innerHTML = t.map(x => `<option value="${x.id}" ${x.ok?'':'disabled'}>${x.label}${x.ok?'':' (no instalado)'}</option>`).join('');
  const f = t.find(x => x.ok);
  if (f) $('#arch').value = f.id;
  fillEx();
  go();
});
