(() => {
  const KEY = 'cube-home-v2', SW = 928, SH = 1080, GAME = 'https://projectcube.pages.dev/', SPRITES = '/assets/sprites/v7/', DIRS = ['se', 'sw', 'nw', 'ne', 's', 'n', 'e', 'w'];
  const $ = s => document.querySelector(s), shell = $('.game-shell'), clone = o => JSON.parse(JSON.stringify(o)), hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  const h = (tag, props, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? e.style.setProperty(a, b) : e.style[a] = b; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat(2).filter(x => x != null && x !== false)); return e; };

  /* ---------- arte original do jogo ---------- */
  function svg(paths, box, size, label) { const N = 'http://www.w3.org/2000/svg', e = document.createElementNS(N, 'svg'); const a = { viewBox: `0 0 ${box} ${box}`, width: size, height: size, 'shape-rendering': 'crispEdges', class: 'pixel-icon svelte-124fsmg', ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) }; for (const k in a) e.setAttribute(k, a[k]); for (const p of paths) { const q = document.createElementNS(N, 'path'); q.setAttribute('fill', p.color); q.setAttribute('d', p.d); e.append(q); } return e; }
  const icon = (n, scale = 1) => svg(Cube.icon(n), 20, 20 * scale), big = n => svg(Cube.big(n), 40, 40);
  const badgeName = id => Cube.badges.find(b => b.id === id)?.name || id, badge = (id, size = 40) => svg(Cube.badgeArt[id], 40, size, badgeName(id));

  const app = a => ({ model: a.model, hair: a.hair, color: a.color, look: { ...Cube.defaults(a.model), ...a.look } });
  const renderRow = (() => { let w, n = 0; const wait = new Map(); const start = () => { w = new Worker(URL.createObjectURL(new Blob([CUBE_AVATAR_WORKER], { type: 'text/javascript' }))); w.onmessage = e => { const p = wait.get(e.data.id); wait.delete(e.data.id); e.data.error ? p[1](Error(e.data.error)) : p[0](e.data.data); }; };
    return (a, dir) => { if (!w) start(); return new Promise((ok, no) => { const id = n++; wait.set(id, [ok, no]); w.postMessage({ id, app: app(a), startRow: DIRS.indexOf(dir), rowCount: 1, detail: 'full' }); }); }; })();
  const cached = (max, make) => { const done = new Map(); return (a, dir) => { const k = dir + JSON.stringify(app(a)); if (!done.has(k)) { done.set(k, make(a, dir)); if (done.size > max) done.delete(done.keys().next().value); } return done.get(k); }; };
  const ROW = 176 * 23 * 4;
  const renderer = cached(80, (a, dir) => renderRow(a, dir).then(d => { const f = new ImageData(176, 176); for (let y = 0; y < 176; y++) f.data.set(d.subarray(y * ROW, y * ROW + 704), y * 704); return f; }));
  const sheet = cached(24, (a, dir) => renderRow(a, dir).then(d => { const c = h('canvas', { width: 176 * 23, height: 176 }); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.subarray(0, ROW * 176)), 176 * 23, 176), 0, 0); return c; }));
  const footOf = f => { let foot = 175; while (foot > 0 && !f.data.subarray(foot * 704, foot * 704 + 704).some((v, i) => i % 4 === 3 && v)) foot--; return foot; };
  // mesmos recortes do jogo: card 96x176 a partir de x=40; retrato de amigo 96x96
  function avatar(a, name, dir = 'sw') { const c = h('canvas', { class: 'avatar-portrait', width: 96, height: 176, role: 'img', 'aria-label': 'Avatar de ' + name }); renderer(a, dir).then(f => c.getContext('2d').putImageData(f, -40, 0)); return c; }
  function portrait(o) { const c = h('canvas', { class: 'svelte-oi4jrk', width: 96, height: 96, style: { width: '48px', height: '48px' } }); renderer(o.avatar, 'sw').then(f => c.getContext('2d').putImageData(f, -40, -8)); return h('span', { class: 'portrait svelte-oi4jrk', 'aria-hidden': 'true' }, c, h('span', { class: 'presence svelte-oi4jrk' + (o.online ? ' on' : '') })); }

  const paints = {}; const paint = id => paints[id] ||= (() => { const c = h('canvas', { width: 64, height: 64 }), g = c.getContext('2d'), d = g.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const v = Cube.pixel(id, x, y); d.data.set([v >> 16 & 255, v >> 8 & 255, v & 255, 255], (y * 64 + x) * 4); } g.putImageData(d, 0, 0); return c.toDataURL(); })();
  // Mobílias: usa os PNGs oficiais quando a home roda no domínio do jogo (ou com a pasta copiada)
  let furniOk = false; const furni = k => { const f = Cube.furni[k]; return h('div', { class: 'furni', role: 'img', 'aria-label': f.name, style: { width: f.width / 2 * 1 + 'px', height: f.height / 2 + 'px' } }, [f.shadow, f.file, f.over].filter(Boolean).map(s => h('img', { src: SPRITES + s, alt: '', width: f.width / 2, height: f.height / 2, draggable: 'false' }))); };

  /* ---------- estado ---------- */
  const homes = clone(HOMES); try { Object.assign(homes, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(homes)); return true; } catch { return false; } };
  const uid = () => 'i' + Math.random().toString(36).slice(2, 9);
  Object.values(homes).forEach(o => o.items.forEach((it, i) => { it.id ||= uid(); it.z ??= i + 1; }));
  let who = 'eu', home, editing = false, selected = null, tab = 'Ícones', past = [], stopSky;
  const snap = () => { past.push(JSON.stringify(home)); if (past.length > 60) past.shift(); }, change = f => { snap(); f(); render(); };
  const byName = n => n === homes.eu.name || n === HOMES.eu.name ? 'eu' : homes[n] ? n : null;
  const btn = (t, f, primary, p = {}) => h('button', { type: 'button', class: 'inspector-button' + (primary ? ' inspector-primary' : ''), onclick: f, ...p }, t);

  const link = k => '#home/' + encodeURIComponent(k);
  /* ---------- widgets, com o markup do jogo ---------- */
  const people = names => h('ul', { class: 'friends-list svelte-anvr6d' }, names.map(byName).filter(Boolean).map(k => h('li', { class: 'friend-row svelte-anvr6d' }, h('a', { class: 'friend-open svelte-anvr6d', href: link(k) }, portrait(homes[k]), h('span', { class: 'friend-text svelte-anvr6d' }, h('strong', { class: 'svelte-anvr6d' }, homes[k].name), h('span', { class: 'svelte-anvr6d' }, homes[k].online ? 'Online' : 'Offline'))))));
  const widgets = {
    perfil: ['Perfil', () => h('div', { class: 'card' }, h('div', { class: 'player-card-portrait' }, avatar(home.avatar, home.name)), h('header', { class: 'player-card-head' }, h('h2', { class: 'gold' }, home.name), h('p', { class: 'soft' }, home.online ? 'Online' : 'Offline'), h('p', { style: { marginTop: '8px' } }, home.motto)), h('div', { class: 'player-badges' }, home.badges.slice(0, 4).map(b => h('div', { class: 'player-badge', title: badgeName(b) }, badge(b)))))],
    quartos: ['Quartos', () => h('ul', { class: 'room-list' }, home.rooms.map(roomRow))],
    amigos: ['Amigos', () => people(home.friends)],
    emblemas: ['Emblemas', () => h('div', { class: 'badges' }, home.badges.map(b => h('div', { class: 'badge-choice svelte-goj81q', title: Cube.badges.find(x => x.id === b)?.description }, badge(b), h('span', { class: 'svelte-goj81q' }, badgeName(b)))))],
    recados: ['Livro de visitas', () => { const input = h('input', { class: 'svelte-anvr6d', placeholder: 'Escreva um recado…', maxlength: 200, autocomplete: 'off', 'aria-label': 'Seu recado' });
      return h('div', { class: 'friends-console svelte-anvr6d' }, h('div', { class: 'chat-log svelte-anvr6d', role: 'log', tabindex: 0 }, home.guestbook.length ? home.guestbook.map(m => h('div', { class: 'bubble svelte-anvr6d last' + (byName(m.by) === 'eu' ? ' mine' : '') }, h('p', { class: 'svelte-anvr6d' }, h('strong', {}, m.by), h('br'), m.text), h('time', { class: 'svelte-anvr6d' }, m.at))) : h('p', { class: 'empty' }, 'Nenhum recado ainda. Assine primeiro!')),
        h('form', { class: 'chat-form svelte-anvr6d', onsubmit: e => { e.preventDefault(); const text = input.value.trim(); if (!text) return; home.guestbook.push({ by: homes.eu.name, at: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), text }); persist(); render(); toast('Recado enviado.'); } }, input, h('button', { class: 'pixel-button send svelte-anvr6d', 'aria-label': 'Enviar recado' }, icon('send')))); }],
    nota: ['Avaliação', () => { const all = [...home.votes, ...(home.myVote ? [home.myVote] : [])], avg = all.reduce((a, b) => a + b, 0) / (all.length || 1); return [h('p', {}, `Média ${avg.toFixed(1).replace('.', ',')} em ${all.length} votos`), h('div', { class: 'votes' }, [1, 2, 3, 4, 5].map(n => h('button', { 'aria-label': 'Dar nota ' + n, disabled: who === 'eu', onclick: () => { home.myVote = n; persist(); render(); toast('Você deu nota ' + n + '.'); } }, icon(n <= Math.round(home.myVote || avg) ? 'heart' : 'heartEmpty', 2)))), h('p', { class: 'soft' }, who === 'eu' ? 'Quem visita sua home vota aqui.' : home.myVote ? 'Seu voto: ' + home.myVote : 'Clique para votar.')]; }],
  };

  /* ---------- palco ---------- */
  const label = it => it.type === 'widget' ? widgets[it.kind][0] : it.type === 'note' ? 'Balão' : it.type === 'badge' ? badgeName(it.kind) : it.type === 'furni' ? Cube.furni[it.kind].name : it.type === 'avatar' ? 'Avatar' : it.kind;
  const art = it => it.type === 'badge' ? badge(it.kind, 80) : it.type === 'icon' ? icon(it.kind, 2) : it.type === 'big' ? big(it.kind) : it.type === 'furni' ? furni(it.kind) : avatar(home.avatar, home.name, it.dir || 'sw');
  function itemEl(it) {
    let e;
    if (it.type === 'widget') { const [t, body] = widgets[it.kind]; e = h('section', { class: 'item floating-window ' + it.kind }, h('div', { class: 'window-header' }, h('h2', { class: 'window-handle' }, h('span', { class: 'window-grip', 'aria-hidden': 'true' }), h('span', {}, t)), editing && h('button', { class: 'window-close', 'aria-label': 'Tirar ' + t, onclick: () => remove(it.id) }, icon('close'))), h('div', { class: 'window-body' }, body())); }
    else if (it.type === 'note') e = h('div', { class: 'item world-speech' }, h('div', { class: 'speech-body' }, it.text));
    else if (it.type === 'letter') e = h('div', { class: 'item letter' }, it.kind);
    else e = h('div', { class: 'item' }, art(it));
    e.dataset.id = it.id; Object.assign(e.style, { left: it.x + 'px', top: it.y + 'px', zIndex: it.z });
    if (editing) { e.tabIndex = 0; e.setAttribute('role', 'group'); e.setAttribute('aria-label', label(it) + ', mova com as setas'); e.classList.toggle('sel', it.id === selected); e.querySelectorAll('a,input,form button,[tabindex]').forEach(x => x.tabIndex = -1); }
    return e;
  }
  const find = id => home.items.find(i => i.id === id), elOf = id => $(`[data-id="${id}"]`);
  function render() {
    const st = $('#stage'), focus = document.activeElement?.dataset?.id; shell.classList.toggle('editing', editing);
    $('#title').textContent = who === 'eu' ? editing ? 'Editando minha home' : 'Minha home' : 'Home de ' + home.name; document.title = $('#title').textContent + ' · Project Cube';
    $('#actions').replaceChildren(...(who !== 'eu' ? [btn('Ver outras homes', () => location.hash = 'comunidade')] : editing ? [btn('Inventário', () => { $('#inv').hidden = !$('#inv').hidden; render(); }, 0, { 'aria-pressed': String(!$('#inv').hidden) }), btn('Visual', lookDialog), btn('Desfazer', undo, 0, { disabled: !past.length }), btn('Cancelar', cancel), btn('Salvar', save, 1)] : [btn('Editar home', edit, 1)]));
    stopSky?.(); stopSky = null; st.dataset.bg = home.bg; st.style.background = home.bg === 'sky' || home.bg === 'grid' ? '' : `url(${paint(home.bg)}) 0 0/128px`;
    const items = [...home.items].filter(i => i.type !== 'furni' || furniOk).sort((a, b) => a.y - b.y || a.x - b.x).map(itemEl);
    if (home.bg === 'sky') { const c = h('canvas'); items.unshift(h('div', { class: 'bgsky' }, c)); stopSky = Cube.sky(c); }
    st.replaceChildren(...items);
    if (editing) drawInv(); else $('#inv').hidden = true;
    tools(); if (focus) elOf(focus)?.focus({ preventScroll: true });
  }
  const windowParts = (t, close, ...body) => [h('div', { class: 'window-header' }, h('div', { class: 'window-handle' }, h('span', { class: 'window-grip', 'aria-hidden': 'true' }), h('span', {}, t)), h('button', { class: 'window-close', 'aria-label': 'Fechar ' + t, onclick: close }, icon('close'))), h('div', { class: 'window-body' }, body)];
  function clamp(it, e = elOf(it.id)) { it.x = Math.round(Math.max(0, Math.min(SW - e.offsetWidth, it.x))); it.y = Math.round(Math.max(0, Math.min(SH - e.offsetHeight, it.y))); e.style.left = it.x + 'px'; e.style.top = it.y + 'px'; }
  function tools() {
    $('#tools')?.remove(); const it = editing && selected && find(selected); if (!it || !elOf(it.id)) return; const zs = home.items.map(i => i.z), e = elOf(it.id);
    const bar = h('div', { id: 'tools', class: 'furniture-notice', role: 'toolbar', 'aria-label': 'Ajustar ' + label(it) }, it.type === 'note' && btn('Texto', () => noteDialog(it)), it.type === 'avatar' && btn('Girar', () => change(() => { const o = ['sw', 's', 'se', 'e', 'ne', 'n', 'nw', 'w']; it.dir = o[(o.indexOf(it.dir || 'sw') + 1) % 8]; })), btn('Frente', () => change(() => { it.z = Math.max(...zs) + 1; })), btn('Trás', () => change(() => { home.items.forEach(i => i.z++); it.z = 1; })), btn('Tirar', () => remove(it.id)));
    $('#stage').append(bar); bar.style.left = Math.max(8, Math.min(SW - bar.offsetWidth - 8, it.x)) + 'px'; bar.style.top = (it.y > 72 ? it.y - bar.offsetHeight - 14 : Math.min(SH - 64, it.y + e.offsetHeight + 14)) + 'px';
  }
  const remove = id => change(() => { home.items = home.items.filter(i => i.id !== id); if (selected === id) selected = null; });
  function select(id) { selected = id; document.querySelectorAll('.item.sel').forEach(e => e.classList.remove('sel')); if (id) elOf(id)?.classList.add('sel'); tools(); }
  function dragger(e, move, end) { const { clientX: x, clientY: y, pointerId: id } = e, m = v => v.pointerId === id && move(v.clientX - x, v.clientY - y), u = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); end?.(); }; addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', u); }
  $('#stage').addEventListener('pointerdown', e => {
    if (!editing || e.button || e.target.closest('#tools,.window-close')) return; const el = e.target.closest('.item'); if (!el) return select(null);
    const it = find(el.dataset.id), ox = it.x, oy = it.y; select(it.id); let moved = false;
    dragger(e, (dx, dy) => { if (!moved && Math.hypot(dx, dy) < 4) return; if (!moved) { snap(); moved = true; $('#tools')?.remove(); } it.x = ox + dx; it.y = oy + dy; clamp(it, el); }, () => { if (moved) render(); });
  });
  $('#stage').addEventListener('dblclick', e => { const el = editing && e.target.closest('.item'), it = el && find(el.dataset.id); if (it?.type === 'note') noteDialog(it); });
  $('#stage').addEventListener('focusin', e => { const id = editing && e.target.dataset.id; if (id && id !== selected) select(id); });
  for (const id of ['#inv']) $(id).addEventListener('pointerdown', e => { if (!e.target.closest('.window-handle')) return; const w = $(id), r = w.getBoundingClientRect(); dragger(e, (dx, dy) => Object.assign(w.style, { width: r.width + 'px', left: Math.max(0, Math.min(innerWidth - r.width, r.left + dx)) + 'px', top: Math.max(44, Math.min(innerHeight - 60, r.top + dy)) + 'px', right: 'auto', bottom: 'auto' })); });
  addEventListener('keydown', e => {
    if (!editing || $('#dlg').open || e.target.matches('input,textarea,select')) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return undo(); }
    if (!selected || e.target.closest('#inv')) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { e.preventDefault(); if (!e.repeat) snap(); const it = find(selected), s = e.shiftKey ? 20 : 4; it.x += d[0] * s; it.y += d[1] * s; clamp(it); tools(); }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(selected); } if (e.key === 'Escape') select(null);
  });
  addEventListener('beforeunload', e => { if (editing && past.length) e.preventDefault(); });

  /* ---------- inventário ---------- */
  function add(it) { change(() => { const r = $('#stage').getBoundingClientRect(), sc = $('.scroll'), n = home.items.length % 6; Object.assign(it, { id: uid(), z: Math.max(0, ...home.items.map(i => i.z)) + 1, x: sc.scrollLeft + Math.min(SW, sc.clientWidth) / 2 - 130 + n * 24, y: Math.max(20, innerHeight / 2 - r.top - 180 + n * 24) }); home.items.push(it); selected = it.id; }); clamp(it); tools(); }
  function drawInv() {
    const inv = $('#inv'), keep = inv.dataset.tab === tab ? inv.querySelector('.cells')?.scrollTop || 0 : 0; inv.dataset.tab = tab;
    const cell = (cls, name, kids, f, p = {}) => h('button', { class: cls, title: name, 'aria-label': name, onclick: f, ...p }, kids);
    const T = {
      ...(furniOk && { 'Mobílias': () => Object.keys(Cube.furni).map(k => cell('inventory-thumbnail', Cube.furni[k].name, h('img', { src: SPRITES + Cube.furni[k].file, alt: '', loading: 'lazy' }), () => add({ type: 'furni', kind: k }))) }),
      'Ícones': () => [...Cube.bigs.map(k => cell('inventory-thumbnail', k, big(k), () => add({ type: 'big', kind: k }))), ...Cube.icons.map(k => cell('inventory-thumbnail', k, icon(k, 2), () => add({ type: 'icon', kind: k })))],
      'Emblemas': () => home.badges.map(k => cell('badge-choice svelte-goj81q', badgeName(k), badge(k), () => add({ type: 'badge', kind: k }))),
      'Avatar': () => ['sw', 's', 'se', 'e', 'ne', 'n', 'nw', 'w'].map(d => cell('inventory-thumbnail av', 'Avatar ' + d, avatar(home.avatar, home.name, d), () => add({ type: 'avatar', kind: 'eu', dir: d }))),
      'Textos': () => [cell('inventory-thumbnail', 'Balão de fala', icon('chat', 2), () => { const it = { type: 'note', text: 'Escreva aqui' }; add(it); noteDialog(it); }), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÃÇÉÊÍÓÕÚ0123456789!?'].map(c => typeof c === 'string' ? cell('inventory-thumbnail', 'Letra ' + c, h('strong', { class: 'gold' }, c), () => add({ type: 'letter', kind: c })) : c),
      'Fundos': () => [cell('paint-card', 'Quadriculado clássico', [h('span', { class: 'paint grid' }), 'Quadriculado clássico'], () => change(() => { home.bg = 'grid'; }), { 'aria-pressed': String(home.bg === 'grid') }), cell('paint-card', 'Céu do jogo', 'Céu do jogo', () => change(() => { home.bg = 'sky'; }), { 'aria-pressed': String(home.bg === 'sky') }), ...Cube.paints.filter(p => !p.exclusive).map(p => cell('paint-card', p.name, [h('span', { class: 'paint', style: { background: `url(${paint(p.id)}) 0 0/128px` } }), p.name], () => change(() => { home.bg = p.id; }), { 'aria-pressed': String(home.bg === p.id) }))],
      'Janelas': () => Object.keys(widgets).map(k => cell('paint-card', widgets[k][0], widgets[k][0], () => add({ type: 'widget', kind: k }), { disabled: home.items.some(i => i.type === 'widget' && i.kind === k) })),
    };
    if (!T[tab]) tab = 'Ícones';
    inv.replaceChildren(...windowParts('Inventário', () => { inv.hidden = true; render(); }, h('div', { class: 'inventory-tabs', role: 'tablist' }, Object.keys(T).map(t => h('button', { role: 'tab', 'aria-selected': String(t === tab), onclick: () => { tab = t; drawInv(); } }, t))), h('div', { class: 'cells' + (tab === 'Fundos' || tab === 'Janelas' ? ' two' : '') }, T[tab]())));
    inv.querySelector('.cells').scrollTop = keep;
  }

  /* ---------- diálogos ---------- */
  const dlg = $('#dlg'), close = () => dlg.close(), open = (cls, ...k) => { dlg.className = 'login-card ' + cls; dlg.replaceChildren(...k); dlg.showModal(); };
  const ask = (q, yes, f) => open('', h('h2', {}, q), h('div', { class: 'end' }, btn('Voltar', close), btn(yes, () => { close(); f(); }, 1)));
  function noteDialog(it) { const t = h('textarea', { class: 'field', maxlength: 240, 'aria-label': 'Texto do balão' }); t.value = it.text; open('', h('h2', {}, 'Balão de fala'), t, h('div', { class: 'end' }, btn('Voltar', close), btn('Pronto', () => { close(); change(() => { it.text = t.value.trim() || '…'; }); clamp(it); tools(); }, 1))); t.select(); }

  // Editor de visual: mesmas categorias, peças, nomes e cores do jogo
  function lookDialog() {
    const A = app(home.avatar), X = c => `${c} svelte-18xqyjf`, V = c => `${c} svelte-jvgvci`; let group = 0, dir = 0; const turn = ['sw', 's', 'se', 'e', 'ne', 'n', 'nw', 'w'];
    const piece = Object.fromEntries(Cube.pieces.map(p => [p.color, p.piece])), direct = p => p === 'model' || p === 'hair' || p === 'color', get = p => direct(p) ? A[p] : A.look[p];
    const isColor = p => /Color$/.test(p) || p === 'skinTone' || p === 'color';
    const values = p => p === 'model' ? ['male', 'female'] : p === 'color' ? Cube.colors : p === 'hair' ? Object.keys(Cube.hairs).filter(k => ['any', A.model].includes(Cube.hairs[k].model)) : Cube.options(A.model)[p];
    const usable = p => !(piece[p] && A.look[piece[p]] === 'none') && !(p === 'beardColor' && A.look.beard === 'none') && !((p === 'legs' || p === 'legsColor') && Cube.isFull(A.look.top)) && values(p).length > 1;
    const swatch = (p, v) => p === 'skinTone' ? Cube.skin[v].hex : p === 'color' ? v : p === 'hairColor' ? Cube.hair[v] : p === 'beardColor' ? (v ? Cube.hair[v - 1] : null) : p === 'topColor' && !v ? A.color : piece[p] ? (v ? Cube.metal[v - 1] : null) : v ? Cube.cloth[v - 1] : null;
    const set = (p, v) => { if (direct(p)) A[p] = v; else A.look[p] = v; if (p === 'model') { const o = Cube.options(v), d = Cube.defaults(v); for (const k in d) if (!o[k].includes(A.look[k])) A.look[k] = d[k]; if (!values('hair').includes(A.hair)) A.hair = v === 'male' ? 'crop' : 'bob'; } draw(); };
    const cv = h('canvas', { class: 'svelte-18xqyjf', width: 176, height: 176, 'aria-label': 'Prévia do avatar' }), tabs = h('div', { class: X('visual-tabs'), role: 'tablist' }), opts = h('div', { class: X('visual-options') });
    const name = h('input', { class: 'field', id: 'pn', maxlength: 18 }), motto = h('input', { class: 'field', id: 'pm', maxlength: 48 }); name.value = home.name; motto.value = home.motto; let job = 0;
    function draw() {
      const j = ++job; renderer(A, turn[dir]).then(f => j === job && cv.getContext('2d').putImageData(f, 0, 0));
      tabs.replaceChildren(...Cube.groups.map((g, i) => h('button', { class: 'svelte-18xqyjf', role: 'tab', 'aria-selected': String(i === group), onclick: () => { group = i; draw(); } }, g.title)));
      const pos = {}; opts.querySelectorAll('[data-part]').forEach(e => pos[e.dataset.part] = e.querySelector('.visual-swatches').scrollLeft);
      opts.replaceChildren(...Cube.groups[group].parts.filter(({ part }) => usable(part)).map(({ part: p, label: l }) => {
        if (!isColor(p)) { const s = h('select', { class: 'svelte-18xqyjf', id: 'v-' + p, onchange: () => { set(p, s.value); $('#v-' + p)?.focus(); } }, values(p).map(v => h('option', { value: v }, Cube.names[p][v]))); s.value = get(p); return h('div', { class: X('visual-field wide') }, h('label', { for: 'v-' + p }, l), s); }
        const row = h('div', { class: V('visual-swatches'), role: 'group', 'aria-label': l, style: { '--count': 8 } }, values(p).map(v => { const c = swatch(p, v); return h('button', { class: 'svelte-jvgvci' + (c == null ? ' original' : ''), 'aria-label': `${l}: ${Cube.names[p][v]}`, 'aria-pressed': String(get(p) === v), style: { background: c == null ? 'transparent' : hex(c) }, onclick: () => set(p, v) }); }));
        const go = d => () => row.scrollBy({ left: d * row.clientWidth }); return h('div', { class: V('palette'), 'data-part': p }, h('div', { class: V('caption') }, h('span', {}, l), h('strong', { class: 'svelte-jvgvci' }, Cube.names[p][get(p)])), h('div', { class: V('carousel') }, h('button', { class: V('palette-arrow'), 'aria-label': 'Cores anteriores de ' + l, onclick: go(-1) }, icon('prev')), row, h('button', { class: V('palette-arrow'), 'aria-label': 'Próximas cores de ' + l, onclick: go(1) }, icon('next'))));
      })); opts.querySelectorAll('[data-part]').forEach(e => e.querySelector('.visual-swatches').scrollLeft = pos[e.dataset.part] || 0);
    }
    const spin = d => () => { dir = (dir + d + 8) % 8; draw(); };
    open('look', h('div', { class: 'names' }, h('label', { for: 'pn' }, 'Apelido', name), h('label', { for: 'pm' }, 'Missão', motto)),
      h('div', { class: X('visual-editor'), style: { margin: 0 } }, h('div', { class: X('visual-layout') }, h('section', { class: X('visual-preview') }, cv, h('div', { class: X('preview-controls') }, h('button', { class: X('avatar-turn'), 'aria-label': 'Girar para a esquerda', onclick: spin(-1) }, icon('rotateBack')), h('span'), h('button', { class: X('avatar-turn'), 'aria-label': 'Girar para a direita', onclick: spin(1) }, icon('rotate')))), h('section', { class: X('visual-settings') }, tabs, opts)),
        h('footer', { class: X('visual-footer') }, h('span', { class: 'svelte-18xqyjf' }), h('button', { class: 'svelte-18xqyjf', onclick: close }, 'Cancelar'), h('button', { class: X('save-visual'), onclick: () => { close(); change(() => { home.avatar = A; home.name = name.value.trim() || home.name; home.motto = motto.value.trim(); }); } }, 'Aplicar visual'))));
    draw();
  }
  let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 2600); };

  /* ---------- fluxo ---------- */
  function edit() { home = clone(homes.eu); past = []; selected = null; editing = true; $('#inv').hidden = false; render(); }
  function leave() { editing = false; selected = null; past = []; home = homes[who]; render(); header(); }
  function save() { homes.eu = clone(home); const ok = persist(); leave(); toast(ok ? 'Home salva neste navegador.' : 'Não foi possível salvar: o navegador bloqueou o armazenamento.'); }
  function cancel() { past.length ? ask('Descartar as mudanças?', 'Descartar', leave) : leave(); }
  function undo() { if (!past.length) return; home = JSON.parse(past.pop()); if (!find(selected)) selected = null; render(); }

  /* ---------- cenário: texturas e projeção isométrica do jogo ---------- */
  const tint = (n, k) => [n >> 16 & 255, n >> 8 & 255, n & 255].reduce((a, v) => a << 8 | Math.min(255, v * k), 0);
  function room(wall, floor, w, d, tall) {
    const T = 32, W = (w + d) * T, H = tall + (w + d) * T / 2 + 12, im = new ImageData(W, H), sh = Cube.shade(wall, floor), ox = d * T;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = x - ox, py = y - tall, u = (px + 2 * py) / 2, v = (2 * py - px) / 2, up = Math.abs(px) / 2 - py; let n = -1;
      if (u >= 0 && v >= 0 && u < w * T && v < d * T) n = Cube.pixel(floor, Math.floor(u), Math.floor(v));
      else if (up > 0 && up <= tall - 4 && (px >= 0 ? px < w * T : -px <= d * T)) n = up > tall - 8 ? (px < 0 ? sh.capLeft : sh.capRight) : tint(Cube.pixel(wall, px < 0 ? -px - 1 : px, Math.floor(tall - up)), px < 0 ? .92 : 1);
      else if (u >= 0 && v >= 0) { const low = px < (w - d) * T ? (px + d * T) / 2 + d * T / 2 : (w * T - px) / 2 + w * T / 2; if (py >= low && py < low + 8) n = px < (w - d) * T ? sh.floorLeft : sh.floorRight; }
      if (n >= 0) im.data.set([n >> 16 & 255, n >> 8 & 255, n & 255, 255], (y * W + x) * 4);
    }
    const image = h('canvas', { width: W, height: H }); image.getContext('2d').putImageData(im, 0, 0);
    return { image, W, H, iso: (x, y, z = 0) => [ox + (x - y) * T, tall + (x + y) * T / 2 - z] };
  }
  const A = k => homes[k].avatar;

  const MOVES = { idle: [[0, 12, 0, 12, 0, 1], [900, 1100, 900, 1100, 700, 140]], dance: [[18, 19, 20, 19, 18, 21, 22, 21], 125], walk: [[2, 3, 4, 5], 125], wave: [[6, 7], 300], talk: [[10, 11], [320, 480]], sit: [[8, 13, 8, 13, 8, 9], [900, 1100, 900, 1100, 700, 140]], sitWave: [[16, 17], 300] };
  const frameOf = (move, t) => { const [cols, ms] = MOVES[move], d = cols.map((_, i) => ms[i] ?? ms); let rest = t % d.reduce((a, b) => a + b, 0), i = 0; while (rest >= d[i]) rest -= d[i++]; return cols[i]; };
  const facing = (dx, dy) => ({ '1,0': 'se', '-1,0': 'nw', '0,1': 'sw', '0,-1': 'ne', '1,1': 's', '-1,-1': 'n', '1,-1': 'e', '-1,1': 'w' })[[Math.sign(Math.round(dx * 4)), Math.sign(Math.round(dy * 4))].join()] || 's';
  const pick = list => list[Math.floor(Math.random() * list.length)];
  function furniSprite(r, paint, edge = 0x1a1a22) {
    const im = new ImageData(r.W, r.H), set = (x, y, n) => { if (x >= 0 && y >= 0 && x < r.W && y < r.H) im.data.set([n >> 16 & 255, n >> 8 & 255, n & 255, 255], (y * r.W + x) * 4); };
    const poly = (pts, n) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) { let pos = 0, neg = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], side = (q[0] - p[0]) * (y + .5 - p[1]) - (q[1] - p[1]) * (x + .5 - p[0]); if (side > 0) pos++; else if (side < 0) neg++; }); if (!pos || !neg) set(x, y, n); } };
    const flat = (x, y, w, d, n, z = 0) => poly([r.iso(x, y, z), r.iso(x + w, y, z), r.iso(x + w, y + d, z), r.iso(x, y + d, z)], n);
    const box = (x, y, w, d, z, tall, n) => { const P = r.iso; poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + tall), P(x, y + d, z + tall)], tint(n, .8)); poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + tall), P(x + w, y, z + tall)], tint(n, .94)); flat(x, y, w, d, tint(n, 1.12), z + tall); };
    const ball = (x, y, z, rad, n, squash = 1) => { const [cx, cy] = r.iso(x, y, z); for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const q = Math.hypot(i + .5, (j + .5) / squash); if (q <= rad) set(Math.floor(cx + i), Math.floor(cy + j), tint(n, 1.2 - (i + j) / rad * .16 - q / rad * .22)); } };
    paint({ box, ball, flat, set });
    if (edge != null) { const solid = (x, y) => x >= 0 && y >= 0 && x < r.W && y < r.H && im.data[(y * r.W + x) * 4 + 3], rim = []; for (let y = 0; y < r.H; y++) for (let x = 0; x < r.W; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) rim.push([x, y]); rim.forEach(([x, y]) => set(x, y, edge)); }
    const c = h('canvas', { width: r.W, height: r.H }); c.getContext('2d').putImageData(im, 0, 0); return c;
  }
  const LINES = ['Oi, gente!', 'Bora dançar!', 'Que som!', 'Alguém troca mobi?', 'Amei esse quarto', 'Hahaha', 'Bem-vindo!', 'Quem quer ser amigo?', 'Solta o som, DJ!', 'Cola na minha home', ':dance'], HELLOS = ['Oi! Tudo bem?', 'Oiê!', 'Vem dançar com a gente!', 'Bem-vindo ao lobby!', 'Cria sua conta e vem!'];
  function lobbyScene() {
    const r = room('wall-lobby', 'floor-parquet', 8, 7, 132), c = h('canvas', { class: 'scene', width: r.W * 2, height: r.H * 2, 'aria-hidden': 'true' }), g = c.getContext('2d'), sprite = (paint, edge) => furniSprite(r, paint, edge);
    const DISCO = [0xff5fa2, 0x4fc3ff, 0xffd23f, 0x7dff6a, 0xb47cff];
    const furniture = [
      { key: -2, frames: [0, 1, 2, 3].map(k => sprite(({ flat }) => { for (let x = 3; x < 7; x++) for (let y = 3; y < 6; y++) { flat(x, y, 1, 1, 0x1c1c26); flat(x + .08, y + .08, .84, .84, DISCO[(x + y + k) % DISCO.length]); } }, null)) },
      { key: -1, frames: [sprite(({ flat }) => { flat(1, 1, 2, 3.4, 0xb23a3a); flat(1.15, 1.15, 1.7, 3.1, 0xe0b04a); flat(1.3, 1.3, 1.4, 2.8, 0xb23a3a); }, null)] },
      { key: 1, frames: [sprite(({ box, ball }) => { box(.2, .2, .6, .6, 0, 16, 0xb8632e); box(.25, .25, .5, .5, 16, 2, 0x5a3a22); [[.5, .5, 40, 10], [.3, .62, 32, 8], [.68, .36, 34, 8], [.42, .4, 52, 7], [.62, .6, 48, 7]].forEach(([x, y, z, s]) => ball(x, y, z, s, 0x3f9a45)); })] },
      { key: 2.9, frames: [sprite(({ box }) => { const n = 0xc8453a; box(.05, 1.2, .35, 2.8, 0, 28, n); box(.05, 1.2, .95, .3, 0, 17, n); box(.4, 1.5, .6, 2.2, 0, 11, n); box(.4, 1.5, .6, 2.2, 11, 3, 0xe1584c); box(.05, 3.7, .95, .3, 0, 17, n); })] },
      { key: 4.4, frames: [sprite(({ box }) => { box(1.8, 2.45, .2, .2, 0, 9, 0x5a3a22); box(1.45, 2.05, .9, 1, 9, 4, 0x9a6234); box(1.65, 2.3, .14, .14, 13, 5, 0xf4f1e8); box(2, 2.6, .16, .16, 13, 7, 0xd8443a); })] },
      ...[2.1, 6.1].map(x => ({ key: x + 1.2, frames: [6, 8].map(s => sprite(({ box, ball }) => { box(x, .15, .8, .7, 0, 46, 0x2b2b36); ball(x + .4, .85, 32, s, 0x6a6a7a); ball(x + .4, .85, 32, s - 3, 0x1a1a22); ball(x + .4, .85, 13, 4, 0x6a6a7a); })) })),
      { key: 6, frames: [0, 1, 2, 3].map(k => sprite(({ box, ball }) => { box(3.2, 1, 2.6, .9, 0, 24, 0x30303c); box(3.15, .95, 2.7, 1, 24, 3, 0x17171e); [[3.75, 0xd8443a], [5.15, 0x4fc3ff]].forEach(([x, n]) => { ball(x, 1.45, 28, 9, 0x2a2a2a, .5); ball(x, 1.45, 28, 2, n, .5); }); for (let i = 0; i < 8; i++) box(3.35 + i * .3, 1.9, .18, .02, 6 + (i + k) % 3 * 4, 4, DISCO[(i + k) % DISCO.length]); })) },
      { key: 6.2, frames: [sprite(({ box }) => { box(.35, 5.5, .34, .34, 0, 4, 0x3a3a44); box(.45, 5.6, .14, .14, 4, 46, 0x55555f); box(.28, 5.42, .48, .48, 50, 16, 0xf6d27a); })] },
      { key: 99, frames: [0, 1].map(k => sprite(({ ball, set }) => { const [cx, cy] = r.iso(5, 4.5, 190); for (let y = 0; y < cy - 12; y++) set(Math.floor(cx), y, 0x8a8a96); ball(5, 4.5, 190, 12, 0xc8d0dc); for (let j = -10; j <= 10; j += 4) for (let i = -10; i <= 10; i += 4) if (Math.hypot(i, j) < 10 && (i + j + k * 4) % 8 === 0) set(Math.floor(cx + i), Math.floor(cy + j), 0xffffff); }, 0x3a3a48)) },
    ];
    const pony = { ...A('Pipoca'), hair: 'ponytail', look: { top: 'striped', legs: 'skirt', hairColor: 3 } }, mullet = { ...A('eu'), hair: 'mullet', color: 13995911, look: { top: 'flannel', legs: 'joggers', hairColor: 4, hat: 'beanie', hatColor: 25 } }, crop = { ...A('DJ Bit'), hair: 'crop', look: { top: 'hoodie', topColor: 9, legs: 'jeans', feet: 'sneakers', hairColor: 1 } };
    const cast = [
      { name: 'DJ Bit', a: A('DJ Bit'), x: 4.5, y: .5, dir: 's', move: 'dance' },
      { name: 'Pipoca', a: A('Pipoca'), x: 3.5, y: 3.6, dir: 'se', move: 'dance' },
      { name: 'Maré', a: A('Maré'), x: 5.6, y: 3.5, dir: 'sw', move: 'dance' },
      { name: 'Lia', a: pony, x: 4.4, y: 5.3, dir: 'e', move: 'dance' },
      { name: homes.eu.name, a: A('eu'), x: .7, y: 2.1, z: 9, key: 3, dir: 'se', move: 'sit', beats: [['sit', 5200], ['sitWave', 1500]] },
      { name: 'Téo', a: crop, x: .7, y: 3.2, z: 9, key: 3.1, dir: 'se', move: 'sit', beats: [['sit', 3800], ['sitWave', 1200]], offset: 2600 },
      { name: 'Caio', a: mullet, x: 7.5, y: 6.5, dir: 'nw', move: 'walk', path: [[2.5, 6.5], 'wave', [2.5, 5], 'talk', [2.5, 6.5], [7.5, 6.5], [7.5, 2.5], 'wave', [7.5, 6.5]] },
    ];
    const look = p => { const k = p.dir; p.sheets ||= {}; if (!(k in p.sheets)) { p.sheets[k] = null; sheet(p.a, k).then(s => p.sheets[k] = { s, foot: footOf(s.getContext('2d').getImageData(0, 0, 176, 176)) }); } return p.sheets[k]; };
    const walk = (p, dt) => { p.step ??= 0; const s = p.path[p.step % p.path.length]; if (typeof s === 'string') { p.move = s; p.dir = 's'; p.wait = (p.wait ?? 2600) - dt; if (p.wait <= 0) { p.wait = null; p.step++; } return; } const dx = s[0] - p.x, dy = s[1] - p.y, len = Math.hypot(dx, dy), go = dt / 520; if (len <= go) { p.x = s[0]; p.y = s[1]; p.step++; return; } p.move = 'walk'; p.dir = facing(dx, dy); p.x += dx / len * go; p.y += dy / len * go; };
    const bubbles = []; let t = 0, last = 0, talk = 1400;
    const top = p => { const s = look(p), [sx, sy] = r.iso(p.x, p.y, p.z || 0); return s && [sx * 2, sy * 2 - s.foot + 6]; };
    const say = (p, text) => { const at = top(p); if (!at) return; bubbles.forEach(b => b.line++); bubbles.push({ name: p.name, text, x: at[0], base: 190, y: Math.min(at[1], 190), line: 0 }); };
    let hover = null;
    const hit = e => { const b = c.getBoundingClientRect(), mx = (e.clientX - b.left) * c.width / b.width, my = (e.clientY - b.top) * c.height / b.height; return cast.filter(p => { const [sx, sy] = r.iso(p.x, p.y, p.z || 0); return Math.abs(mx - sx * 2) < 30 && my > sy * 2 - 124 && my < sy * 2 + 8; }).sort((a, b) => (b.key ?? b.x + b.y) - (a.key ?? a.x + a.y))[0] || null; };
    c.addEventListener('pointermove', e => { hover = hit(e); c.style.cursor = hover ? 'pointer' : ''; });
    c.addEventListener('pointerleave', () => { hover = null; });
    c.addEventListener('click', e => { const p = hit(e); if (!p) return; if (!p.forced) { p.was = p.dir; p.base = p.move; } p.forced = p.z ? 'sitWave' : 'wave'; p.until = t + 1800; if (!p.z) p.dir = 's'; talk = Math.max(talk, 1600); say(p, pick(HELLOS)); });
    function step(dt) {
      t += dt;
      cast.forEach(p => { if (p.forced) { if (t < p.until) return void (p.move = p.forced); p.forced = null; p.dir = p.was; p.move = p.base; } if (p.beats) { let k = (t + (p.offset || 0)) % p.beats.reduce((a, b) => a + b[1], 0); p.move = p.beats.find(b => (k -= b[1]) < 0)[0]; } if (p.path) walk(p, dt); });
      if ((talk -= dt) <= 0) { talk = 2200 + Math.random() * 1800; say(pick(cast), pick(LINES)); }
      bubbles.forEach(b => b.y += (b.base - b.line * 38 - b.y) * Math.min(1, dt / 140));
      while (bubbles.length && (bubbles[0].line > 4 || bubbles[0].y < -40)) bubbles.shift();
    }
    function bubble(b) {
      g.font = 'bold 18px "Pequeno Pixel"'; const nw = g.measureText(b.name + ': ').width; g.font = '18px "Pequeno Pixel"';
      const w = Math.ceil(nw + g.measureText(b.text).width) + 24, tall = 32, x = Math.round(Math.max(4, Math.min(c.width - w - 4, b.x - w / 2))), y = Math.round(b.y);
      g.globalAlpha = Math.max(0, Math.min(1, (b.y + 40) / 80, 1 - b.line * .12));
      g.fillStyle = '#000'; g.fillRect(x + 2, y, w - 4, tall); g.fillRect(x, y + 2, w, tall - 4); g.fillStyle = '#fff'; g.fillRect(x + 2, y + 2, w - 4, tall - 4);
      g.fillStyle = '#000'; g.textBaseline = 'middle'; g.fillText(b.text, x + 12 + nw, y + tall / 2 + 1); g.font = 'bold 18px "Pequeno Pixel"'; g.fillText(b.name + ':', x + 12, y + tall / 2 + 1);
      g.globalAlpha = 1;
    }
    function nameTag(p) {
      const at = top(p); if (!at) return; g.font = '18px "Pequeno Pixel"'; const w = Math.ceil(g.measureText(p.name).width) + 16, x = Math.round(at[0] - w / 2), y = Math.round(at[1] - 10);
      g.fillStyle = '#0e0e10'; g.fillRect(x + 2, y, w - 4, 26); g.fillRect(x, y + 2, w, 22); g.fillStyle = '#26262a'; g.fillRect(x + 2, y + 2, w - 4, 22);
      g.fillStyle = '#f2c94c'; g.textBaseline = 'middle'; g.fillText(p.name, x + 8, y + 14);
    }
    function draw() {
      const beat = Math.floor(t / 240); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(r.image, 0, 0, c.width, c.height);
      [...furniture.map(f => ({ key: f.key, paint: () => g.drawImage(f.frames[beat % f.frames.length], 0, 0, c.width, c.height) })),
       ...cast.map(p => ({ key: p.key ?? p.x + p.y, paint: () => { const s = look(p), [sx, sy] = r.iso(p.x, p.y, p.z || 0); if (s) g.drawImage(s.s, frameOf(p.move, t + p.x * 97) * 176, 0, 176, 176, Math.round(sx * 2 - 88), Math.round(sy * 2 - s.foot + 6), 176, 176); } }))]
        .sort((a, b) => a.key - b.key).forEach(d => d.paint());
      if (hover) nameTag(hover);
      bubbles.forEach(bubble);
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = now => { if (!c.isConnected && last) return; if (!still) step(Math.min(100, now - (last || now))); last = now; draw(); still ? setTimeout(() => frame(performance.now()), 500) : requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
    return c;
  }
  function playersOnline() {
    const base = Object.values(homes).flatMap(o => o.rooms).reduce((s, r) => s + r[1], 0) * 12, label = h('span', { 'aria-live': 'off' });
    const tick = () => { label.textContent = `${(base + Math.floor(Math.random() * 41) - 20).toLocaleString('pt-BR')} jogadores conectados`; };
    tick(); setInterval(tick, 6000); return label;
  }
  function skyline() {
    const W = 960, H = 120, c = h('canvas', { class: 'skyline', width: W, height: H, 'aria-hidden': 'true' }), g = c.getContext('2d'); let seed = 11, lights = [];
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const block = (x, w, top, [body, dim], lit) => { g.fillStyle = body; g.fillRect(x, top, w, H - top); g.fillStyle = '#ffffff40'; g.fillRect(x, top, w, 2); lights = lights.filter(l => l.x + 2 <= x || l.x >= x + w || l.y + 3 <= top); if (lit) for (let y = top + 5; y < H - 6; y += 6) for (let i = x + 3; i < x + w - 4; i += 5) lights.push({ x: i, y, dim, on: rnd() < .3 }); };
    const far = [['#c4dcf1'], ['#d9cff1'], ['#f2d3df']], near = [['#6f97c2', '#58799c'], ['#8a82c0', '#6c659c'], ['#6aa3b0', '#52818c'], ['#c48aa3', '#9c6b80']];
    for (let x = -10; x < W; x += 14 + rnd() * 26) block(Math.round(x), 18 + Math.round(rnd() * 22), Math.round(28 + rnd() * 40), far[Math.floor(rnd() * far.length)]);
    for (let x = -6; x < W; x += 18 + rnd() * 30) block(Math.round(x), 16 + Math.round(rnd() * 22), Math.round(56 + rnd() * 40), near[Math.floor(rnd() * near.length)], 1);
    const tower = Math.round(W * .72); block(tower, 30, 16, ['#5b77a8', '#475e87'], 1); g.fillStyle = '#5b77a8'; g.fillRect(tower + 14, 4, 2, 12);
    g.fillStyle = '#4c6a92'; g.fillRect(0, H - 6, W, 6); g.fillStyle = '#7fa8cf'; g.fillRect(0, H - 6, W, 1);
    const paintLights = () => lights.forEach(l => { g.fillStyle = l.on ? '#ffeaa0' : l.dim; g.fillRect(l.x, l.y, 2, 3); });
    paintLights(); let blink = 0;
    const id = setInterval(() => { if (!c.isConnected && blink) return clearInterval(id); for (let i = 0; i < 4; i++) { const l = pick(lights); l.on = !l.on; } paintLights(); g.fillStyle = blink++ % 2 ? '#ff4d4d' : '#7a2a2a'; g.fillRect(tower + 13, 1, 4, 3); }, 900);
    return c;
  }

  /* ---------- login e cadastro (formulário do jogo) ---------- */
  let user = sessionStorage.getItem('cube-user'), next = '';
  // Demonstração: nada é enviado nem guardado além do apelido. Para produção, chame a API do jogo aqui.
  function enter(name, isNew) { if (name) homes.eu.name = name; persist(); user = homes.eu.name; sessionStorage.setItem('cube-user', user); $('#login').replaceChildren(); const to = isNew ? 'home/eu' : next || 'inicio'; next = ''; location.hash === '#' + to ? route() : location.hash = to; if (isNew) setTimeout(() => { edit(); lookDialog(); }, 60); else toast('Bem-vindo de volta, ' + user + '!'); }
  function loginView(mode = 'login') {
    const reg = mode === 'register', K = c => c + ' svelte-1n46o8q', err = h('p', { class: 'login-error', role: 'alert', hidden: true });
    const pass = (id, ac) => { const i = h('input', { class: 'field', id, type: 'password', required: true, minlength: 12, maxlength: 128, autocomplete: ac, placeholder: 'Pelo menos 12 caracteres' }), b = h('button', { type: 'button', 'aria-label': 'Mostrar senha', onclick: () => { const s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.setAttribute('aria-label', s ? 'Ocultar senha' : 'Mostrar senha'); b.replaceChildren(icon(s ? 'eye-closed' : 'eye')); } }, icon('eye')); return h('div', { class: 'pass' }, i, b); };
    const name = h('input', { class: 'field', id: 'name', required: true, minlength: 3, maxlength: 20, autocomplete: 'username', spellcheck: 'false', autocapitalize: 'off', placeholder: 'De 3 a 20 letras' }), p1 = pass('password', reg ? 'new-password' : 'current-password'), p2 = reg && pass('password-confirmation', 'new-password');
    const caps = h('p', { class: K('login-help') + ' caps', role: 'status', hidden: true }, 'Caps Lock está ativado.'), capsCheck = e => { if (e.getModifierState) caps.hidden = !(e.target.type === 'password' && e.getModifierState('CapsLock')); };
    const tabs = h('div', { class: 'room-tabs login-tabs', role: 'tablist', 'aria-label': 'Acesso' }, [['login', 'Entrar'], ['register', 'Criar conta']].map(([m, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(mode === m), onclick: () => mode !== m && loginView(m) }, t)));
    const form = h('form', { class: K('login-card'), onkeydown: capsCheck, onkeyup: capsCheck, onsubmit: e => { e.preventDefault(); const n = name.value.trim(); if (n.length < 3) { err.textContent = 'O apelido precisa de pelo menos 3 letras.'; err.hidden = false; return name.focus(); } if (reg && p1.firstChild.value !== p2.firstChild.value) { err.textContent = 'As senhas não são iguais.'; err.hidden = false; return p2.firstChild.focus(); } enter(n, reg); } },
      tabs, h('strong', { class: K('beta-title') }, 'Project Cube · Beta'), h('h2', {}, reg ? 'Crie sua conta' : 'Entre na sua conta'), h('p', { class: K('login-lead') }, reg ? 'Use o convite de um jogador para receber o emblema Beta Tester.' : 'Entre com seu apelido e senha. Novos cadastros exigem convite.'),
      h('label', { for: 'name' }, 'Apelido'), name, h('label', { for: 'password' }, 'Senha'), p1, caps,
      reg && [h('label', { for: 'password-confirmation' }, 'Confirmar senha'), p2, h('label', { for: 'invite-code', style: { marginTop: '12px' } }, 'Código de convite'), h('input', { class: K('field'), id: 'invite-code', required: true, maxlength: 40, autocomplete: 'off', spellcheck: 'false', placeholder: 'Cole o código recebido' })], err,
      h('button', { class: 'inspector-button inspector-primary login-submit' }, reg ? 'Criar conta e entrar' : 'Entrar'),
      h('div', { class: 'demo' }, h('span', { class: 'or' }, 'ou'), h('button', { type: 'button', class: 'inspector-button demo-enter', onclick: () => enter() }, 'Entrar com conta de teste'), h('p', {}, 'Demonstração: nada é enviado. Não digite sua senha real.')));
    const top = $('#login .login-top') || h('header', { class: 'login-top' }, h('span', { class: 'wordmark' }, 'Project Cube'), h('p', { class: 'tagline' }, 'Faça amigos, decore seu quarto e caia na festa!'), h('span', { class: 'live' }, h('i', { 'aria-hidden': 'true' }), playersOnline()), h('button', { type: 'button', class: 'inspector-button inspector-primary join', onclick: () => loginView('register') }, 'Criar conta'));
    const lobby = $('#login .lobby') || h('div', { class: 'lobby' }, h('div', { class: 'room-wrap' }, lobbyScene()), h('p', { class: 'hero-note' }, h('strong', {}, 'Festa no lobby!'), ' Clique nos jogadores para dar um oi.'));
    const today = $('#login .today') || h('section', { class: 'today', 'aria-labelledby': 'today-title' }, h('h2', { id: 'today-title' }, 'Hotel hoje'),
      h('ul', {}, NEWS.slice(0, 3).map((a, i) => h('li', {}, h('a', { href: '#noticias/' + i, title: 'Entre para ler: ' + a.title, onclick: () => $('#name')?.focus() }, h('span', { class: 'art' }, icon(a.icon, 2)), h('span', {}, h('time', {}, a.at.slice(0, 5)), h('strong', {}, a.title)))))),
      h('aside', { class: 'safe' }, h('span', { class: 'art' }, icon('lock', 2)), h('span', {}, h('strong', {}, 'Fique esperto'), h('span', {}, 'A equipe nunca pede sua senha.'))));
    $('#login').replaceChildren(top, h('div', { class: 'entry' + (reg ? ' reg' : '') }, form), lobby, today); document.title = (reg ? 'Criar conta' : 'Entrar') + ' · Project Cube';
    if (matchMedia('(pointer: fine)').matches) name.focus({ preventScroll: true });
    fitLogin();
  }
  function fitLogin() {
    const entry = $('#login .entry'); if (!entry?.clientHeight) return; const parts = [...entry.children]; parts.forEach(p => p.style.zoom = '');
    const shown = parts.filter(p => p.offsetHeight), gaps = (parseFloat(getComputedStyle(entry).rowGap) || 0) * (shown.length - 1), need = shown.reduce((s, p) => s + p.offsetHeight, 0);
    const scale = (entry.clientHeight - gaps) / need; if (scale < 1) parts.forEach(p => p.style.zoom = Math.max(.6, scale).toFixed(3));
  }

  /* ---------- portal ---------- */
  const go = (t, href, primary = 1) => h('a', { class: 'inspector-button' + (primary ? ' inspector-primary' : ''), href }, t);
  const tip = (g, t) => Cube.help.findIndex(x => x.label === g && x.tips.some(y => y[0] === t));
  const panel = (title, kind, ...body) => h('section', { class: 'panel ' + kind }, h('h2', { class: 'panel-tag' }, title), body);
  const tileArt = (name, scale = 2) => h('span', { class: 'art' }, icon(name, scale));
  const TABS = [['inicio', 'Início', 'home'], ['noticias', 'Notícias', 'mail'], ['home/eu', 'Minha home', 'pencil'], ['comunidade', 'Comunidade', 'community'], ['ajuda', 'Ajuda', 'help']];
  let banner, online;
  function header(tabNow = location.hash.slice(1).split('/')[0]) {
    if (!user) return; const mine = tabNow === 'home' && who === 'eu', now = tabNow === 'home' ? mine ? 'home/eu' : 'comunidade' : tabNow;
    $('#top').replaceChildren(h('div', { class: 'portal-top' }, h('a', { class: 'wordmark', href: '#inicio' }, 'Project Cube'),
      h('nav', { id: 'tabs', 'aria-label': 'Portal' }, TABS.map(([k, t, i]) => h('a', { href: '#' + k, 'aria-current': k === now ? 'page' : null }, icon(i), t))),
      h('button', { type: 'button', class: 'leave', onclick: () => { if (editing && past.length) return ask('Sair sem salvar?', 'Sair', logout); logout(); } }, 'Sair'),
      h('a', { class: 'inspector-button inspector-primary join', href: GAME }, 'Entrar no jogo')));
  }
  function logout() { if (editing) leave(); user = null; sessionStorage.removeItem('cube-user'); location.hash = 'login'; }
  const avgOf = o => { const v = [...o.votes, ...(o.myVote ? [o.myVote] : [])]; return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1).replace('.', ',') : null; };
  const newsTile = (a, i, now) => h('li', {}, h('a', { class: 'tile', href: '#noticias/' + i, 'aria-current': i === now ? 'page' : null }, tileArt(a.icon), h('span', {}, h('time', {}, a.at.slice(0, 5)), h('strong', {}, a.title))));
  const leadStory = (a, href) => h(href ? 'a' : 'div', { class: 'tile lead', href }, tileArt(a.icon, 3), h('span', {}, h('time', {}, a.at), h('strong', {}, a.title), h('p', {}, a.lead)));
  const roomTile = ([n, c, max]) => h('li', {}, h('a', { class: 'tile room', href: GAME, 'aria-label': `${n}, ${c} de ${max}` }, tileArt(c >= max ? 'lock' : 'rooms'), h('span', {}, h('strong', {}, n), h('span', { class: 'meter', style: { '--fill': c / max } })), h('b', { class: 'count' }, `${c}/${max}`)));
  const friendTile = k => h('li', {}, h('a', { class: 'tile', href: link(k) }, portrait(homes[k]), h('span', {}, h('strong', {}, homes[k].name), h('span', {}, homes[k].online ? 'Online' : 'Offline'))));
  const roomRow = ([n, c, max]) => h('li', { class: 'room-list-item' }, h('div', { class: 'room-row-line' }, h('a', { class: 'room-enter', href: GAME, 'aria-label': `${n}, ${c} de ${max}` }, h('span', { class: 'room-name' }, n), h('span', { class: 'occupancy', 'data-level': c === 0 ? 'empty' : c >= max ? 'full' : c <= 15 ? 'low' : 'busy', style: { '--fill': c / max } }, h('span', {}, String(c))))));
  const pages = {
    inicio: ['Início', () => {
      const me = homes.eu, rooms = Object.values(homes).flatMap(o => o.rooms).sort((a, b) => b[1] - a[1]).slice(0, 5), last = me.guestbook.at(-1), score = avgOf(me);
      const todo = [['coin', tip('Missões', 'Como jogar'), 'Missões diárias', 'Uma missão de cada categoria por dia.'], ['swap', tip('Trocas', 'Negociar'), 'Troque mobílias', 'Toque no avatar de alguém e escolha Negociar.'], ['home', tip('Quartos', 'Colaboradores'), 'Decore em grupo', 'Convide amigos para colaborar no seu quarto.'], ['dice', tip('Avatar', 'Visual'), 'Mude o visual', 'Experimente cabelos, roupas e acessórios.'], ['dance', 3, 'Dança do VIP', 'Digite :dance no chat e troque o estilo.'], ['ticket', 5, Cube.help[5].title, 'Corra até o ladrilho da cor certa.']];
      banner ||= lobbyScene(); online ||= playersOnline();
      return [h('div', { class: 'hero' },
        h('div', { class: 'hero-room' }, h('div', { class: 'room-wrap' }, banner), h('p', { class: 'hero-note' }, h('strong', {}, `Oi, ${me.name}!`), ' A festa do DJ Bit está rolando. Clique nos jogadores para dar um oi.'), h('span', { class: 'live' }, h('i', { 'aria-hidden': 'true' }), online)),
        panel('Meu perfil', 'me-card', h('div', { class: 'me-head' }, h('span', { class: 'face' }, avatar(me.avatar, me.name)), h('div', {}, h('strong', { class: 'me-name' }, me.name), h('p', {}, me.motto), h('ul', { class: 'chips' }, h('li', {}, `${me.friends.length} amigos`), h('li', {}, `${me.guestbook.length} recados`), score && h('li', {}, 'Nota ' + score)))),
          h('div', { class: 'badges-row' }, me.badges.map(b => h('span', { title: badgeName(b) }, badge(b)))), h('div', { class: 'actions' }, go('Minha home', '#home/eu'), go('Comunidade', '#comunidade', 0)))),
        panel('Hotel hoje', 'today', leadStory(NEWS[0], '#noticias/0'), h('div', { class: 'side' }, h('ul', { class: 'tiles' }, NEWS.slice(1, 4).map((a, k) => newsTile(a, k + 1))), h('div', { class: 'tile safe' }, tileArt('lock'), h('span', {}, h('strong', {}, 'Fique esperto'), h('span', {}, 'A equipe nunca pede sua senha.'))), h('a', { class: 'more', href: '#noticias' }, 'Todas as notícias »'))),
        h('div', { class: 'cols' },
          panel('Quartos cheios', 'rooms', h('ul', { class: 'tiles' }, rooms.map(roomTile))),
          panel('Homes dos amigos', 'friends', h('ul', { class: 'tiles' }, me.friends.map(byName).filter(Boolean).map(friendTile)), last && h('a', { class: 'paper', href: '#home/eu' }, h('strong', {}, 'Último recado de ' + last.by), last.text)),
          panel('Para fazer no hotel', 'todo', h('ul', { class: 'tiles' }, todo.map(([ic, n, title, text]) => h('li', {}, h('a', { class: 'tile', href: '#ajuda/' + n }, tileArt(ic), h('span', {}, h('strong', {}, title), h('span', {}, text))))))))];
    }],
    noticias: ['Notícias', n => { const i = NEWS[+n] ? +n : 0, a = NEWS[i]; return h('div', { class: 'split' }, panel('Notícia', 'reader', h('article', { class: 'article' }, leadStory(a), a.body.map(p => h('p', {}, p)), h('a', { class: 'more', href: '#inicio' }, '« Voltar ao início'))), panel('Arquivo', 'archive', h('ul', { class: 'tiles' }, NEWS.map((x, k) => newsTile(x, k, i))))); }],
    comunidade: ['Comunidade', () => panel('Comunidade', 'people', h('ul', { class: 'tiles' }, Object.keys(homes).map(k => { const o = homes[k], a = avgOf(o); return h('li', {}, h('article', { class: 'tile person' }, h('span', { class: 'face' }, avatar(o.avatar, o.name)), h('div', { class: 'info' }, h('strong', {}, o.name), h('span', { class: 'status' + (o.online ? ' on' : '') }, o.online ? 'Online' : 'Offline'), h('p', {}, o.motto), a && h('span', { class: 'score' }, 'Nota ' + a), h('div', { class: 'badges-row' }, o.badges.slice(0, 4).map(b => h('span', { title: badgeName(b) }, badge(b, 32)))), go(k === 'eu' ? 'Minha home' : 'Visitar home', link(k))))); })))],
    ajuda: ['Ajuda', n => { const i = Cube.help[+n] ? +n : 0; return panel('Ajuda', 'help', h('div', { class: 'help-tabs', role: 'tablist', 'aria-label': 'Assuntos' }, Cube.help.map((g, j) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === j), onclick: () => location.hash = 'ajuda/' + j }, g.label))), h('h3', {}, Cube.help[i].title), h('ul', { class: 'tiles' }, Cube.help[i].tips.map(([t, x]) => h('li', {}, h('div', { class: 'tile' }, h('span', {}, h('strong', {}, t), h('span', {}, x))))))); }],
  };

  let last = '';
  function route() {
    let [page, arg] = location.hash.slice(1).split('/'); try { arg = decodeURIComponent(arg ?? ''); } catch { arg = ''; }
    if (!user) { if (page && page !== 'login') next = location.hash.slice(1); $('#site').hidden = $('#inv').hidden = true; $('#login').hidden = false; if (!$('#login form')) loginView(); return; }
    if (page !== 'home' && !pages[page]) return location.replace('#inicio');
    if (page === 'home' && !homes[arg]) return location.replace('#home/eu');
    const leaving = editing && !(page === 'home' && arg === 'eu');
    if (leaving) { if (past.length) { const to = location.hash; history.replaceState(null, '', '#home/eu'); return ask('Sair sem salvar?', 'Sair', () => { leave(); location.hash = to; }); } leave(); }
    $('#login').hidden = true; $('#site').hidden = false; const isHome = page === 'home'; $('#homeview').hidden = !isHome; $('#portal').hidden = isHome;
    if (isHome) { if (!editing) { who = arg; home = homes[arg]; render(); } } else { stopSky?.(); stopSky = null; $('#portal').replaceChildren(...[pages[page][1](arg)].flat()); document.title = pages[page][0] + ' · Project Cube'; }
    header(page); if (last !== page) scrollTo(0, 0); last = page;
  }
  addEventListener('hashchange', route); addEventListener('resize', fitLogin); document.fonts.ready.then(fitLogin); Cube.sky($('#sky canvas')); $('#sky').after(skyline()); route();
  if (location.protocol !== 'file:') { const probe = new Image(); probe.onload = () => { furniOk = true; if (user && !$('#homeview').hidden) render(); }; probe.src = SPRITES + 'armchair-0.png'; }
})();
