const $ = s => document.querySelector(s),
  esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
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
  if (!data) return;
  if (!data.ok) {
    o.innerHTML = `<pre class="err">${esc(data.error)}</pre>`;
    return;
  }
  const all = data.funcs.flatMap(f => f.ins),
    n = all.reduce((a, i) => a + i.hex.length / 2, 0);
  st.textContent = `${all.length} instrucciones - ${n} bytes` + (data.warnings ? ' - con avisos del compilador' : '');
  let h = '';
  if (tab === 'asm') h = '<div class="r"><button id="cpasm">Copiar ensamblador</button></div>' + data.asm.map(x => `<div class="r ${x.k==='label'?'lb':x.k==='data'?'dt':''}" data-l="${x.line??''}"><span class="n">${x.line??''}</span>${esc(x.t)}</div>`).join('');
  else if (tab === 'mc') h = (all.some(i => i.fields) ? '<div class="r lg"><span class="f-op">opcode</span><span class="f-reg">registros</span><span class="f-fn">funciones</span><span class="f-imm">inmediatos</span></div>' : '') + data.funcs.filter(f => f.ins.length).map(f => `<h3>${esc(f.name)}</h3><table><tr><th>Direccion<th>Hex<th>Binario<th>Instruccion</tr>` + f.ins.map(i => `<tr data-l="${i.line??''}"><td>${i.addr}<td class="h">${i.hex}<td class="b">${fb(i)}<td>${esc(i.text)}</tr>`).join('') + '</table>').join('');
  else if (tab === 'vhd') h = vhdPanel(all);
  else h = `<div class="r"><button id="dl">Descargar .bin</button></div><pre style="margin:10px 16px" class="b">${all.map(i=>`<span data-l="${i.line??''}">${i.addr}  ${grp(i.bits)}</span>`).join('\n')}</pre>`;
  o.innerHTML = h || '<div class="empty">Sin resultado.</div>';
  if (tab === 'vhd') vhdBind(all);
  if (tab === 'asm') asmBind();
  const d = $('#dl');
  if (d) d.onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes(all)]));
    a.download = 'salida.bin';
    a.click();
  };
  mark();
}

// Copia solo el ensamblador (sin numeros de linea) para pegarlo en un simulador.
function asmBind() {
  const b = $('#cpasm');
  if (!b) return;
  const text = data.asm.map(x => x.k === 'label' ? x.t : '    ' + x.t.replace(/\s{2,}/g, ' ')).join('\n');
  b.onclick = () => {
    navigator.clipboard.writeText(text);
    b.textContent = 'Copiado ✓';
    setTimeout(() => { b.textContent = 'Copiar ensamblador'; }, 1500);
  };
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