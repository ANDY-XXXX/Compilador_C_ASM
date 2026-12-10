import sys, json, dis
try:
    code = compile(open(sys.argv[1]).read(), 'main.py', 'exec')
except SyntaxError as e:
    print(json.dumps({'error': f'Linea {e.lineno}: {e.msg}'})); sys.exit(0)
funcs = []
def walk(c):
    ins = list(dis.get_instructions(c)); rows = []; line = None
    for i, x in enumerate(ins):
        ln = getattr(x, 'line_number', None)
        if ln is None:
            p = getattr(x, 'positions', None); ln = p.lineno if p else None
        if ln is None and isinstance(x.starts_line, int) and not isinstance(x.starts_line, bool): ln = x.starts_line
        line = ln if ln is not None else line
        end = ins[i + 1].offset if i + 1 < len(ins) else len(c.co_code)
        raw = c.co_code[x.offset:end]
        rows.append({'addr': hex(x.offset), 'hex': raw.hex(), 'bits': ''.join(f'{b:08b}' for b in raw),
                     'text': (x.opname + ' ' + (x.argrepr or '')).strip(), 'line': line, 'fields': None})
    funcs.append({'name': c.co_name, 'ins': rows})
    for k in c.co_consts:
        if hasattr(k, 'co_code'): walk(k)
walk(code)
print(json.dumps({'funcs': funcs}))
