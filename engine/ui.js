/* Warfare — screens, the map and touch controls. The rules live in core.js. */
(function () {
  'use strict';
  const W = window.WARFARE, $ = id => document.getElementById(id);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('warfare:' + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('warfare:' + k, JSON.stringify(v)); } catch (e) { /* private mode: play without saving */ } },
    del(k) { try { localStorage.removeItem('warfare:' + k); } catch (e) { } }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nm = x => esc(W.nm(x));
  let scn = null, game = null, sel = null, target = null, sendN = 0, flash = null;

  function show(id) { ['home', 'setup', 'game'].forEach(s => $(s).classList.toggle('on', s === id)); if (id === 'game') { resize(); } window.scrollTo(0, 0); }
  function setLang(l) { W.lang = l; store.set('lang:' + scn.id, l); }
  function txt(t) { return esc(game ? game.text(t) : t.replace(/\{f:(\w+)\}/g, (m, id) => W.nm(scn.factions.find(f => f.id === id)))); }
  function langPicker() {
    if (!scn.langs) return '';
    return '<div class="row" style="margin:0 0 16px;justify-content:center"><span>Names in</span><div class="seg">' +
      scn.langs.map(l => '<button data-act="lang" data-v="' + l.id + '" class="' + (W.lang === l.id ? 'on' : '') + '">' + l.label + '</button>').join('') + '</div></div>';
  }

  /* ---------- home and setup ---------- */
  function home() {
    game = null; scn = null;
    $('scnList').innerHTML = W.order.map(id => {
      const s = W.scenarios[id];
      return '<button class="card" data-act="scn" data-v="' + id + '"><h2>' + esc(s.name) + '<span class="tag">' + esc(s.place) + ' · AD ' + s.startYear + '</span></h2><p>' +
        esc(s.blurb.replace(/\{f:(\w+)\}/g, (m, f) => W.nm(s.factions.find(x => x.id === f)))) + '</p></button>';
    }).join('') + '<div class="card soon"><h2>More wars to come</h2><p>Each war is its own map, sides and generals on the same rules.</p></div>';
    show('home');
  }
  function setup(id) {
    scn = W.scenarios[id]; game = null;
    if (scn.langs) { const l = store.get('lang:' + scn.id); W.lang = scn.langs.some(x => x.id === l) ? l : scn.langs[0].id; } else W.lang = null;
    $('suTitle').textContent = scn.name.toUpperCase();
    $('suBlurb').innerHTML = txt(scn.blurb);
    $('suLang').innerHTML = langPicker();
    const sv = store.get('save:' + scn.id);
    $('suSave').innerHTML = sv && sv.scn === scn.id && !sv.over ? '<button class="card" data-act="continue"><h2>Continue</h2><p>' +
      nm(scn.factions.find(f => f.id === sv.player)) + ', ' + new W.Game(scn, null, sv).date() + '</p></button>' : '';
    $('suFactions').innerHTML = '<p class="sub" style="margin-bottom:10px">Choose your kingdom</p>' + scn.factions.filter(f => !f.neutral).map(f => {
      const n = scn.provinces.filter(p => p.owner === f.id).length;
      return '<button class="card" data-act="start" data-v="' + f.id + '"><div class="bar" style="background:' + f.color + '"></div><h2>' + nm(f) +
        '<span class="tag">' + esc(f.level || '') + '</span></h2><p>Ruler: ' + esc(W.nm(f.ruler)) + ' · ' + n + ' provinces</p><p>' + esc(f.about || '') + '</p></button>';
    }).join('');
    show('setup');
  }
  function start(player, save) {
    game = new W.Game(scn, player, save); sel = target = null;
    terrLayer = null; show('game'); fit(true); refresh();
    if (!save) help();
  }
  function save() { if (game) store.set('save:' + scn.id, game.s); }

  /* ---------- the map ---------- */
  const cv = $('map'), ctx = cv.getContext('2d');
  let view = { x: 0, y: 0, k: 1 }, minK = 0.3, dpr = 1, cw = 0, ch = 0, terrLayer = null, terrKey = '';
  function resize() {
    const r = $('wrap').getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5); cw = r.width; ch = r.height;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    if (scn) { minK = Math.min(cw / scn.map.w, ch / scn.map.h); clamp(); }
    draw();
  }
  function fit(first) {
    if (!scn || !cw) return;
    minK = Math.min(cw / scn.map.w, ch / scn.map.h);
    view.k = first && minK < 0.6 ? Math.max(minK, Math.min(0.85, Math.max(cw / scn.map.w, ch / scn.map.h))) : minK;
    const c = game && game.P[game.s.fac[game.s.player].capital] || { x: scn.map.w / 2, y: scn.map.h / 2 };
    view.x = cw / 2 - c.x * view.k; view.y = ch / 2 - c.y * view.k; clamp();
  }
  function clamp() {
    view.k = Math.max(minK, Math.min(2.4, view.k));
    const mw = scn.map.w * view.k, mh = scn.map.h * view.k;
    view.x = mw <= cw ? (cw - mw) / 2 : Math.min(0, Math.max(cw - mw, view.x));
    view.y = mh <= ch ? (ch - mh) / 2 : Math.min(0, Math.max(ch - mh, view.y));
  }
  function mix(hex, t) { // blend a colour into the parchment
    const n = parseInt(hex.slice(1), 16), a = [n >> 16, n >> 8 & 255, n & 255], b = [233, 219, 184];
    return a.map((v, i) => Math.round(v * t + b[i] * (1 - t)));
  }
  function territory() { // soft colour for the land each side holds: every spot takes the colour of its nearest province
    const key = game.ids.map(id => game.s.prov[id].owner).join(',');
    if (terrLayer && key === terrKey) return terrLayer;
    const step = 5, w = Math.ceil(scn.map.w / step), h = Math.ceil(scn.map.h / step);
    const c = terrLayer || document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    const ps = scn.provinces.map(p => ({ x: p.x, y: p.y, c: mix(game.F[game.s.prov[p.id].owner].color, 0.5) }));
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      let best = 1e12, col = null; const px = x * step, py = y * step;
      for (const p of ps) { const q = (p.x - px) * (p.x - px) + (p.y - py) * (p.y - py); if (q < best) { best = q; col = p.c; } }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); terrLayer = c; terrKey = key; return c;
  }
  function line(pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); }
  function draw() {
    if (!game || !cw) return;
    const s = game.s, me = s.player, D = scn.decor || {};
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#7fa6b8'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y);
    ctx.lineJoin = ctx.lineCap = 'round';
    // land
    ctx.save();
    if (D.land) { line(D.land); ctx.closePath(); ctx.clip(); }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(territory(), 0, 0, scn.map.w, scn.map.h);
    ctx.restore();
    if (D.land) { line(D.land); ctx.closePath(); ctx.strokeStyle = '#5b4a2f'; ctx.lineWidth = 3; ctx.stroke(); }
    (D.rivers || []).forEach(r => { line(r); ctx.strokeStyle = 'rgba(70,130,170,.75)'; ctx.lineWidth = 7; ctx.stroke(); });
    // roads
    ctx.setLineDash([3, 9]); ctx.strokeStyle = 'rgba(60,45,25,.55)'; ctx.lineWidth = 3;
    scn.links.forEach(l => { const a = game.P[l[0]], b = game.P[l[1]]; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); });
    ctx.setLineDash([]);
    // where the chosen army can go
    const reach = sel && s.prov[sel].owner === me && game.maxSend(sel) > 0 && !s.over ? game.adj[sel] : [];
    reach.forEach(id => {
      const a = game.P[sel], b = game.P[id], foe = s.prov[id].owner !== me;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = foe ? 'rgba(190,40,30,.85)' : 'rgba(255,255,255,.85)'; ctx.lineWidth = id === target ? 9 : 5; ctx.stroke();
    });
    // provinces
    const R = 25;
    scn.provinces.forEach(p => {
      const st = s.prov[p.id], f = game.F[st.owner], cap = s.fac[st.owner].capital === p.id;
      ctx.beginPath(); ctx.arc(p.x, p.y, R + (cap ? 3 : 0), 0, 7); ctx.fillStyle = f.color; ctx.fill();
      ctx.lineWidth = p.id === sel ? 6 : 3; ctx.strokeStyle = p.id === sel ? '#ffd84a' : reach.indexOf(p.id) >= 0 ? (st.owner !== me ? '#ff5a4a' : '#fff') : cap ? '#f6d98a' : 'rgba(30,22,12,.8)'; ctx.stroke();
      if (cap) { ctx.fillStyle = '#ffd84a'; ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', p.x, p.y - R - 12); }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(st.troops, p.x, p.y + 1);
      if (st.owner === me && game.maxSend(p.id) > 0) { ctx.beginPath(); ctx.arc(p.x + R * .72, p.y - R * .72, 6, 0, 7); ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#2a2118'; ctx.stroke(); }
      const gn = game.gensAt(p.id).length;
      if (gn) { ctx.fillStyle = '#2a2118'; ctx.fillRect(p.x - R - 4, p.y - R - 6, 3, 22); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x - R - 1, p.y - R - 6); ctx.lineTo(p.x - R + 13, p.y - R - 1); ctx.lineTo(p.x - R - 1, p.y - R + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      const label = W.nm(p); ctx.font = 'bold 17px Georgia,serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(241,228,198,.9)';
      ctx.strokeText(label, p.x, p.y + R + 14); ctx.fillStyle = '#2a2118'; ctx.fillText(label, p.x, p.y + R + 14);
    });
    // the last march
    if (flash) {
      const a = game.P[flash.from], b = game.P[flash.to], t = Math.min(1, (performance.now() - flash.t0) / 500);
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.strokeStyle = flash.color; ctx.lineWidth = 10; ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = flash.color; ctx.beginPath(); ctx.moveTo(x + 22 * Math.cos(ang), y + 22 * Math.sin(ang)); ctx.lineTo(x + 16 * Math.cos(ang + 2.4), y + 16 * Math.sin(ang + 2.4)); ctx.lineTo(x + 16 * Math.cos(ang - 2.4), y + 16 * Math.sin(ang - 2.4)); ctx.fill();
      ctx.globalAlpha = 1;
      if (performance.now() - flash.t0 < 900) requestAnimationFrame(draw); else { flash = null; requestAnimationFrame(draw); }
    }
  }
  function showMarch(ev) { if (ev) { flash = { from: ev.from, to: ev.to, t0: performance.now(), color: ev.kind === 'move' ? '#ffffff' : game.F[ev.att].color }; draw(); } }

  /* ---------- touch: drag to move the map, pinch to zoom, tap to choose ---------- */
  const pts = new Map(); let moved = 0, pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) moved = 0; pinch = 0; });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 8) { view.x += dx; view.y += dy; clamp(); draw(); } }
    else if (pts.size === 2) {
      const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), r = cv.getBoundingClientRect();
      if (pinch) zoom(d / pinch, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top);
      pinch = d; moved = 99;
    }
  });
  function up(e) { const had = pts.has(e.pointerId); pts.delete(e.pointerId); pinch = 0; if (had && e.type === 'pointerup' && moved <= 8 && !pts.size) { const r = cv.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  function zoom(f, cx, cy) { const k0 = view.k; view.k = Math.max(minK, Math.min(2.4, k0 * f)); const r = view.k / k0; view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; clamp(); draw(); }
  function tap(sx, sy) {
    if (!game) return;
    const mx = (sx - view.x) / view.k, my = (sy - view.y) / view.k, lim = Math.max(34, 30 / view.k);
    let hit = null, best = lim * lim;
    scn.provinces.forEach(p => { const q = (p.x - mx) * (p.x - mx) + (p.y - my) * (p.y - my); if (q < best) { best = q; hit = p.id; } });
    const s = game.s;
    if (hit && sel && hit !== sel && !s.over && s.prov[sel].owner === s.player && game.maxSend(sel) > 0 && game.adj[sel].indexOf(hit) >= 0) {
      target = hit; sendN = game.maxSend(sel);
    } else { sel = hit; target = null; }
    refresh();
  }

  /* ---------- the panel under the map ---------- */
  function stars(n) { return n ? '★'.repeat(n) : '–'; }
  function oddsWord(r) { return r >= 1.6 ? ['Very likely to win', '#1f7a3a'] : r >= 1.2 ? ['Likely to win', '#1f7a3a'] : r >= 0.9 ? ['Could go either way', '#9a6a00'] : r >= 0.65 ? ['Risky', '#a8322a'] : ['Almost hopeless', '#a8322a']; }
  function provInfo(id) {
    const s = game.s, p = game.P[id], st = s.prov[id], f = game.F[st.owner], cap = s.fac[st.owner].capital === id;
    const gens = game.gensAt(id).map(g => nm(g) + ' <small>(attack ' + stars(g.atk) + ', defence ' + stars(g.def) + ')</small>').join('<br>');
    return '<h3><span class="dot" style="background:' + f.color + '"></span>' + nm(p) + (cap ? ' ★' : '') + ' <small style="font-weight:normal">· ' + nm(f) + '</small></h3>' +
      '<div class="meta">Troops: <b>' + st.troops + ',000</b>' + (st.owner === s.player ? ' (' + game.maxSend(id) + ',000 can march)' : '') +
      ' · Gold each season: <b>' + p.income + '</b><br>' + game.terrain[p.terrain || 'plain'].name + (cap ? ', walled capital' : '') +
      ' · Defence ×' + game.defMult(id).toFixed(2) + (gens ? '<br>' + gens : '') + '</div>';
  }
  function refresh() {
    if (!game) return;
    const s = game.s, me = s.player, F = s.fac[me];
    $('tDate').innerHTML = '<span class="dot" style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:' + game.F[me].color + '"></span>' + game.date();
    $('tGold').textContent = '💰 ' + F.gold + ' (+' + game.income(me) + ')';
    $('tArmy').textContent = '⚔ ' + game.troops(me) + '/' + game.supply(me);
    $('endBtn').disabled = !!s.over;
    let h = '';
    if (s.over) h = '<h3>' + (s.over.won ? 'Victory' : 'Defeat') + '</h3><div class="meta">' + txt(s.over.text) + '</div><div class="row"><button class="gold" data-act="again">Play again</button><button class="plain" data-act="home">All wars</button></div>';
    else if (!sel) h = '<h3>' + nm(game.F[me]) + '</h3><p class="hint">Tap one of your provinces to raise troops or march. Provinces with a gold dot still have troops that can march. Drag to move the map, pinch to zoom.</p>';
    else if (target) {
      const foe = s.prov[target].owner !== me, max = game.maxSend(sel); sendN = Math.max(1, Math.min(sendN, max));
      h = '<h3>' + nm(game.P[sel]) + ' → ' + nm(game.P[target]) + '</h3><div class="meta">Send <b id="sendN">' + sendN + ',000</b> of ' + max + ',000' +
        (foe ? ' against <b>' + s.prov[target].troops + ',000</b> · <span class="odds" id="odds"></span>' : '') +
        '<input type="range" id="slider" min="1" max="' + max + '" value="' + sendN + '"></div>' +
        '<div class="row"><button class="' + (foe ? 'red' : 'gold') + '" data-act="go">' + (foe ? 'Attack' : 'March') + '</button><button class="plain" data-act="cancel">Cancel</button></div>';
    } else {
      h = provInfo(sel);
      if (s.prov[sel].owner === me) {
        const m = game.recruitMax(me), c = game.rules.recruitCost;
        h += '<div class="row"><button data-act="rec" data-v="1"' + (m < 1 ? ' disabled' : '') + '>Raise 1,000 (' + c + ' gold)</button>' +
          '<button data-act="rec" data-v="5"' + (m < 5 ? ' disabled' : '') + '>Raise 5,000 (' + c * 5 + ')</button></div>' +
          '<p class="hint">' + (game.maxSend(sel) > 0 ? 'Tap a linked province to march there or attack it.' : 'These troops have marched already, or are new. They can move next season.') +
          (m < 1 ? (F.gold < c ? ' Not enough gold to raise troops.' : ' Your lands can\'t feed a bigger army: take more provinces.') : '') + '</p>';
      }
    }
    $('panel').innerHTML = h;
    if (target && !s.over) { const sl = $('slider'); sl.oninput = () => { sendN = +sl.value; odds(); }; odds(); }
    draw();
  }
  function odds() {
    $('sendN').textContent = sendN + ',000'; const o = $('odds'); if (!o) return;
    const w = oddsWord(game.forecast(sel, target, sendN)); o.textContent = w[0]; o.style.color = w[1];
  }
  let toastT = 0;
  function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
  function modal(html) { $('box').innerHTML = html; $('modal').classList.add('on'); }
  function help() {
    modal('<h2>How to play</h2><ul><li><b>Goal:</b> hold most of the map (' + Math.ceil(game.ids.length * game.rules.winShare) + ' of ' + game.ids.length + ' provinces), or knock out every rival kingdom.</li>' +
      '<li><b>Each season</b> your provinces pay gold. Spend it to raise troops in any province you hold.</li>' +
      '<li><b>March:</b> tap your province, then a linked one. Choose how many to send. You must leave 1,000 behind.</li>' +
      '<li><b>Battles:</b> more troops win. Mountains, rivers and capitals help the defender. Generals (the little flag) make an army stronger, and ride along when at least half the army marches.</li>' +
      '<li>Troops march once a season. Press <b>End turn</b> and the other kingdoms move.</li></ul><button class="gold" data-act="close">Start</button>');
  }
  function menu() {
    modal('<h2>' + esc(scn.name) + '</h2>' + (scn.langs ? '<p>Names in</p><div class="seg" style="margin-bottom:12px">' + scn.langs.map(l => '<button data-act="lang" data-v="' + l.id + '" class="' + (W.lang === l.id ? 'on' : '') + '">' + l.label + '</button>').join('') + '</div>' : '') +
      '<div class="row"><button data-act="help">How to play</button><button data-act="log">Chronicle</button><button data-act="fit">See whole map</button></div>' +
      '<div class="row" style="margin-top:8px"><button class="plain" data-act="again">Start over</button><button class="plain" data-act="home">All wars</button><button class="gold" data-act="close">Back to the map</button></div>');
  }
  function chronicle(list, title) {
    const rows = list.slice().reverse().map(e => '<li><span class="dot" style="background:' + game.F[e.f].color + '"></span>' + (title ? '' : '<small>' + game.date(e.t) + ':</small> ') + txt(e.text) + '</li>').join('');
    modal('<h2>' + (title || 'Chronicle') + '</h2>' + (rows ? '<ul style="list-style:none;padding-left:0">' + rows + '</ul>' : '<p>A quiet season. Nothing changed hands.</p>') + '<button class="gold" data-act="close">Continue</button>');
  }

  /* ---------- buttons ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) { if (e.target.id === 'modal') $('modal').classList.remove('on'); return; }
    const a = b.dataset.act, v = b.dataset.v; if (b.tagName === 'A') e.preventDefault();
    if (a === 'scn') setup(v);
    else if (a === 'home') { $('modal').classList.remove('on'); home(); }
    else if (a === 'lang') { setLang(v); if (game) { menu(); refresh(); } else setup(scn.id); }
    else if (a === 'start') { store.del('save:' + scn.id); start(v); save(); }
    else if (a === 'continue') { const sv = store.get('save:' + scn.id); start(sv.player, sv); }
    else if (a === 'again') { $('modal').classList.remove('on'); store.del('save:' + scn.id); setup(scn.id); }
    else if (a === 'close') $('modal').classList.remove('on');
    else if (a === 'menu') menu();
    else if (a === 'help') help();
    else if (a === 'log') chronicle(game.s.log.slice(-60));
    else if (a === 'fit') { $('modal').classList.remove('on'); fit(false); draw(); }
    else if (a === 'cancel') { target = null; refresh(); }
    else if (a === 'rec') { if (game.recruit(game.s.player, sel, +v)) { save(); refresh(); } }
    else if (a === 'go') {
      const ev = game.march(sel, target, sendN); if (!ev) return;
      if (ev.kind === 'move') { sel = target; }
      else { toast((ev.kind === 'win' ? 'Victory at ' : 'Beaten back at ') + W.nm(game.P[ev.to]) + '. You lost ' + ev.aLoss + ',000, they lost ' + ev.dLoss + ',000.'); if (ev.kind === 'win') sel = target; }
      target = null; save(); refresh(); showMarch(ev);
    }
    else if (a === 'end') {
      const before = game.s.turn, r = game.endTurn(); sel = target = null; save(); refresh();
      const news = r.log.filter(x => x.kind !== 'battle' || x.text.indexOf('{f:' + game.s.player + '}') >= 0);
      if (!game.s.over && news.length) chronicle(news, 'What happened in ' + game.date(before));
      else if (!game.s.over) toast(game.date() + '. Your move.');
    }
  });
  window.addEventListener('resize', resize);
  home();
  const q = new URLSearchParams(location.search).get('war'); if (q && W.scenarios[q]) setup(q);
})();
