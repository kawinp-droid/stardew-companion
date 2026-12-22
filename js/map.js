/* แผนที่ในเกม: ของชิ้นนี้อยู่จุดไหน + หน้ามอนสเตอร์ + เป้าล่าของกิลด์ + สถานะ "วันนี้หาได้ไหม" */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  const P = SDV.places;
  const MINE_BOTTOM = 120;
  const RARE_ROWS = 5;

  const monsterOf = (id) => SDV.monsters.find((m) => m.id === id);
  const monsterImg = (id, cls, size) => '<img class="' + cls + ' mon-img" src="assets/monster/' + id.toLowerCase().replace(/ /g, '-') + '.png" alt="" width="' + size + '" height="' + size + '">';
  const pctText = (p) => (p ? L.fmtDec(p, p < 1 ? 2 : p % 1 ? 1 : 0) + '%' : 'บางครั้ง');
  /** มอนสเตอร์ที่ดรอปของชิ้นนี้ เรียงจากโอกาสมากไปน้อย [{ m, pct }] */
  function droppersOf(name) {
    const out = [];
    SDV.monsters.forEach((m) => { const d = m.drops.find((x) => x[0] === name); if (d) out.push({ m, pct: d[1] }); });
    return out.sort((a, b) => b.pct - a.pct);
  }

  // ---------- จุดของแต่ละอย่าง ----------
  /** รวมช่วงชั้นที่ซ้อนหรือติดกัน (max 0 = ลึกลงไปเรื่อย ๆ) */
  function mergeFloors(list) {
    const out = [];
    list.map((r) => [r[0], r[1] || Infinity]).sort((a, b) => a[0] - b[0]).forEach((r) => {
      const last = out[out.length - 1];
      if (last && r[0] <= last[1] + 2) last[1] = Math.max(last[1], r[1]); // ชั้นลงท้าย 0 ไม่มีมอนสเตอร์ จึงข้ามได้
      else out.push(r);
    });
    return out;
  }
  const floorText = (floors) => (!floors.length ? '' : floors[0][0] === 1 && floors[0][1] === Infinity ? 'ทุกชั้น' : 'ชั้น ' + floors.map((r) => (r[1] === Infinity ? r[0] + ' ขึ้นไป' : r[0] === r[1] ? r[0] : r[0] + '–' + r[1])).join(', '));
  function collector() {
    const map = new Map();
    return {
      add(id, floor, note) {
        if (!P[id]) return;
        if (!map.has(id)) map.set(id, { id, floors: [], notes: [] });
        const s = map.get(id);
        if (floor) s.floors.push(floor);
        if (note && !s.notes.includes(note)) s.notes.push(note);
      },
      list: () => Array.from(map.values()).map((s) => ({ id: s.id, floors: mergeFloors(s.floors), notes: s.notes })),
    };
  }
  /** จุดที่หาของชิ้นนี้ได้ [{ id, floors, notes }] — ของป่าใช้ฤดูปัจจุบันก่อน ถ้าฤดูนี้ไม่ขึ้นใช้ทุกฤดู */
  function spotsOf(name, season) {
    const c = collector();
    const S = SDV.sources;
    (SDV.fishAt[name] || []).forEach((id) => {
      const fl = id === 'mines' && SDV.fishFloors[name];
      if (fl) fl.forEach((n) => c.add(id, [n, n], 'ตกปลา'));
      else c.add(id, null, 'ตกปลา');
    });
    if (window.Farm && window.Farm.hasFish(name)) c.add('farm', null, 'ตกปลา');
    const fo = S.forage[name];
    if (fo) (fo[season] ? [season] : Object.keys(fo)).forEach((s) => fo[s].forEach((a) => c.add(SDV.areaAt[a], null, 'เก็บจากพื้น')));
    const mu = S.museum[name];
    if (mu) {
      mu[0].forEach((a) => c.add(SDV.areaAt[a], null, 'ขุดจุดหนอน'));
      mu[1].forEach((g) => (SDV.itemAt[g] || []).forEach((r) => c.add(r[0], r[1] ? [r[1], r[2]] : null, 'หา ' + g + ' ไปทุบ')));
    }
    (SDV.itemAt[name] || []).forEach((r) => c.add(r[0], r[1] ? [r[1], r[2]] : null));
    droppersOf(name).slice(0, 8).forEach((d) => d.m.at.forEach((a) => c.add(a[0], a[1] ? [a[1], a[2]] : null, d.m.th)));
    return c.list();
  }
  const monsterSpots = (m) => { const c = collector(); m.at.forEach((a) => c.add(a[0], a[1] ? [a[1], a[2]] : null, a[3])); return c.list(); };
  const shopSpots = (ids) => { const c = collector(); ids.forEach((id) => c.add(SDV.shopAt[id] || id, null, window.Shops.list.find((s) => s.id === id).name)); return c.list(); };

  /** ของที่ผู้เล่นยังขาดและหาได้ที่จุดนี้วันนี้ (ปลา บันเดิล พิพิธภัณฑ์) */
  function lackingAt(id, date) {
    const names = [];
    const add = (n) => { if (!names.includes(n)) names.push(n); };
    const here = (n) => spotsOf(n, date.season).some((s) => s.id === id);
    const today = (n) => ['now', 'always'].includes(L.availability(n, date).state);
    SDV.fish.forEach((f) => { if (!Store.isChecked(L.keyPerf('fish', f.name)) && ((SDV.fishAt[f.name] || []).includes(id) || (id === 'farm' && window.Farm && window.Farm.hasFish(f.name))) && today(f.name)) add(f.name); });
    L.neededItems().forEach((x) => { if (here(x.name) && today(x.name)) add(x.name); });
    SDV.museum.artifacts.concat(SDV.museum.minerals).forEach((n) => { if (!Store.isChecked(L.keyMuseum(n)) && here(n)) add(n); });
    return names;
  }

  // ---------- หน้าต่างแผนที่ ----------
  /** ภาพใกล้ของจุดนั้นจากแผนที่จริงในเกม */
  function farmZoom(fishing) {
    const f = window.Farm.current();
    return (f ? window.Farm.mapImg(f, fishing) + (fishing ? '<p>' + window.Farm.fishText(f) + '</p>' : '') : '') +
      '<button type="button" class="btn ghost" data-farm-go>' + (f ? 'ดูฟาร์มของเรา' : 'เลือกแบบฟาร์มเพื่อดูแผนที่') + '</button>';
  }
  function zoomHtml(id) {
    const z = SDV.zoom[id];
    if (!z) return '';
    return '<div class="zoom"><img src="assets/zoom/' + id + '.webp" alt="ภาพใกล้ ' + E(P[id].name) + '" width="480" height="288" loading="lazy">' +
      (z.length ? '<i class="zoom-pin" style="left:' + z[0] + '%;top:' + z[1] + '%"></i>' : '') + '</div>' + (z.length ? '' : '<p class="muted small">เดินหาได้ทั้งโซนนี้</p>');
  }
  function floorBar(floors) {
    const w = (n) => (n / MINE_BOTTOM * 100).toFixed(2);
    return '<div class="floor-bar" aria-hidden="true"><div class="floor-track">' +
      floors.map((r) => { const b = Math.min(r[1], MINE_BOTTOM); const len = Math.max(b - r[0] + 1, 3); return '<i style="left:' + w(Math.min(r[0] - 1, MINE_BOTTOM - len)) + '%;width:' + w(len) + '%"></i>'; }).join('') +
      '</div><div class="floor-nums"><span>1</span><span>40</span><span>80</span><span>120</span></div></div>';
  }
  function chipsOf(names, max) {
    return '<div class="chips">' + names.slice(0, max).map((n) => '<button type="button" class="chip" data-dlg-item="' + E(n) + '">' + window.Search.itemImg(n, 'wiki-chip', 20) + E(n) + '</button>').join('') +
      (names.length > max ? '<button type="button" class="chip" data-map-more>อีก ' + (names.length - max) + ' อย่าง</button>' : '') + '</div>';
  }
  function mapHtml(spots, title, sub, img, back) {
    const S = window.Search;
    const season = Store.date.season;
    const maps = ['valley', 'island'].filter((m) => spots.some((s) => P[s.id].map === m)).map((m) =>
      '<div class="gmap"><img src="assets/map/' + (m === 'island' ? 'island' : season) + '.png" alt="' + (m === 'island' ? 'แผนที่เกาะ Ginger' : 'แผนที่เมือง') + '" width="300" height="180">' +
      spots.map((s, i) => (P[s.id].map === m ? '<button type="button" class="gmap-pin" data-spot="' + i + '" style="left:' + (P[s.id].x / 3).toFixed(2) + '%;top:' + (P[s.id].y / 1.8).toFixed(2) + '%" aria-label="จุดที่ ' + (i + 1) + ' ' + E(P[s.id].name) + '">' + (i + 1) + '</button>' : '')).join('') + '</div>').join('');
    const rows = spots.map((s, i) => {
      const p = P[s.id];
      return '<button type="button" class="spot-row" data-spot="' + i + '" aria-expanded="false"><b class="spot-no">' + (i + 1) + '</b><span class="use-title"><b>' + E(p.name) + '</b>' +
        (s.floors.length ? '<span class="spot-floor">' + floorText(s.floors) + '</span>' : '') + (s.notes.length ? '<span class="muted small">' + E(s.notes.slice(0, 4).join(', ')) + (s.notes.length > 4 ? ' ฯลฯ' : '') + '</span>' : '') + '</span></button>' +
        '<div class="spot-body" data-spot-body="' + i + '" hidden>' + (s.id === 'farm' ? farmZoom(s.notes.includes('ตกปลา')) : zoomHtml(s.id)) + (s.id === 'mines' && s.floors.length ? floorBar(s.floors) : '') +
        (s.id === 'farm' ? '' : '<p>' + E(p.how) + '</p>') + (p.lock ? '<p class="spot-lock">🔒 ' + E(p.lock) + '</p>' : '') + '<div data-spot-more></div></div>';
    }).join('');
    return '<div class="use-dlg-in">' + S.head(img, title, sub) + S.backBtn(back) + maps + rows + '</div>';
  }
  function openMap(spots, title, sub, img, back, skip) {
    const dlg = window.Guide.openDialog(mapHtml(spots, title, sub, img, back));
    const self = { label: 'แผนที่', go: () => openMap(spots, title, sub, img, back, skip) };
    const pick = (i, scroll) => {
      const body = dlg.querySelector('[data-spot-body="' + i + '"]');
      const close = !scroll && !body.hidden;
      dlg.querySelectorAll('[data-spot]').forEach((b) => {
        const on = !close && b.dataset.spot === String(i);
        b.classList.toggle('on', on);
        if (b.classList.contains('spot-row')) b.setAttribute('aria-expanded', on);
      });
      dlg.querySelectorAll('[data-spot-body]').forEach((b) => { b.hidden = close || b !== body; });
      if (close) return;
      const more = body.querySelector('[data-spot-more]');
      const draw = (max) => {
        const names = lackingAt(spots[i].id, Store.date).filter((n) => n !== skip);
        more.innerHTML = names.length ? '<h3 class="sch-h">วันนี้ที่นี่ยังมีของที่คุณขาด</h3>' + chipsOf(names, max) : '';
        more.querySelectorAll('[data-dlg-item]').forEach((b) => b.addEventListener('click', () => window.Search.openItem(b.dataset.dlgItem, self)));
        const m = more.querySelector('[data-map-more]');
        if (m) m.addEventListener('click', () => draw(Infinity));
      };
      draw(8);
      if (scroll) body.previousElementSibling.scrollIntoView({ block: 'nearest' });
    };
    dlg.querySelectorAll('[data-spot]').forEach((b) => b.addEventListener('click', () => pick(+b.dataset.spot, b.classList.contains('gmap-pin'))));
    dlg.querySelectorAll('[data-farm-go]').forEach((b) => b.addEventListener('click', () => { if (window.Farm.current()) window.Farm.open(self); else window.Farm.pick(self, self.go); }));
    if (spots.length) pick(0, true);
    dlg.scrollTop = 0;
    window.Search.wire(dlg, back, self);
  }
  function openFor(name, back) {
    const spots = spotsOf(name, Store.date.season);
    if (spots.length) openMap(spots, name, 'หาได้ ' + spots.length + ' จุด', window.Search.itemImg(name, 'use-dlg-img', 64), back, name);
  }
  function openShops(ids, title, back) {
    openMap(shopSpots(ids), title, 'ร้านอยู่ตรงไหน', '<img class="use-dlg-img mon-img" src="assets/ic/goldbar.png" alt="" width="64" height="64">', back);
  }
  const mapBtn = (attr, label) => '<button type="button" class="btn ghost map-btn" ' + attr + '>🗺️ ' + (label || 'ดูจุดในแผนที่') + '</button>';

  // ---------- มอนสเตอร์ ----------
  const atText = (m) => m.at.map((a) => P[a[0]].name + (a[1] ? ' ' + floorText(mergeFloors([[a[1], a[2]]])) : '')).join(' · ');
  function dropRows(name) {
    const list = droppersOf(name);
    if (!list.length) return '';
    const row = (d) => '<button type="button" class="find-row" data-dlg-mon="' + E(d.m.id) + '">' + monsterImg(d.m.id, 'use-img', 32) + '<span class="use-title"><b>' + E(d.m.th) + '</b><span class="muted small">' + E(atText(d.m)) + '</span></span><b class="mon-pct">' + pctText(d.pct) + '</b></button>';
    return list.slice(0, RARE_ROWS).map(row).join('') + (list.length > RARE_ROWS ? '<details class="details"><summary>อีก ' + (list.length - RARE_ROWS) + ' ตัว</summary>' + list.slice(RARE_ROWS).map(row).join('') + '</details>' : '');
  }
  const goalOf = (id) => SDV.slayer.find((g) => g.of.includes(id));
  const goalText = (g) => 'ล่า' + g.th + ' ' + L.fmt(g.n) + ' ตัว' + (g.reward ? ' ได้ ' + g.reward : '');
  function monsterHtml(id, back) {
    const S = window.Search;
    const m = monsterOf(id);
    const g = goalOf(id);
    const facts = m.at.map((a) => '<b>' + E(P[a[0]].name) + '</b>' + (a[1] ? ' ' + floorText(mergeFloors([[a[1], a[2]]])) : '') + (a[3] ? ' <span class="muted">(' + E(a[3]) + ')</span>' : ''));
    if (m.hp) facts.push('เลือด ' + L.fmt(m.hp) + ' · โจมตี ' + m.dmg);
    return '<div class="use-dlg-in">' + S.head(monsterImg(id, 'use-dlg-img', 64), m.th, id) + S.backBtn(back) +
      S.section('เจอที่ไหน', S.li(facts) + mapBtn('data-mon-map')) +
      S.section('ของที่ดรอป', m.drops.map((d) => '<button type="button" class="find-row" data-dlg-item="' + E(d[0]) + '">' + S.itemImg(d[0], 'use-img', 32) + '<span class="use-title"><b>' + E(d[0]) + '</b><span class="muted small">' + E(S.thaiOf(d[0])) + '</span></span><b class="mon-pct">' + pctText(d[1]) + '</b></button>').join('')) +
      (g ? S.section('เป้าล่าของกิลด์', S.li([E(goalText(g)) + (g.of.length > 1 ? ' <span class="muted">(นับรวม ' + E(g.of.map((x) => monsterOf(x).th).join(', ')) + ')</span>' : '')]) + '<button type="button" class="link-btn dlg-back" data-dlg-goals>ดูเป้าทั้ง ' + SDV.slayer.length + ' ชุด</button>') : '') + '</div>';
  }
  function openMonster(id, back) {
    const m = monsterOf(id);
    const self = { label: m.th, go: () => openMonster(id, back) };
    const dlg = window.Guide.openDialog(monsterHtml(id, back));
    dlg.querySelector('[data-mon-map]').addEventListener('click', () => openMap(monsterSpots(m), m.th, id, monsterImg(id, 'use-dlg-img', 64), self));
    window.Search.wire(dlg, back, self);
  }
  function goalsHtml(back) {
    const S = window.Search;
    return '<div class="use-dlg-in">' + S.head(monsterImg('Green Slime', 'use-dlg-img', 64), 'เป้าล่าของกิลด์', 'ครบแล้วรับรางวัลจาก Gil ที่กิลด์นักผจญภัย') + S.backBtn(back) + SDV.slayer.map((g) =>
      '<div class="goal"><b>' + E(g.th) + ' ' + L.fmt(g.n) + ' ตัว</b>' + (g.reward ? '<span class="muted small">รางวัล ' + E(g.reward) + '</span>' : '') +
      '<div class="chips">' + g.of.map((x) => '<button type="button" class="chip" data-dlg-mon="' + E(x) + '">' + monsterImg(x, 'wiki-chip', 24) + E(monsterOf(x).th) + '</button>').join('') + '</div></div>').join('') + '</div>';
  }
  function openGoals(back) { window.Search.wire(window.Guide.openDialog(goalsHtml(back)), back, { label: 'เป้าล่าของกิลด์', go: () => openGoals(back) }); }

  // ---------- วันนี้หาได้ไหม ----------
  /** "6:00 PM – 2:00 AM" → "18:00–2:00" */
  const clock24 = (t) => t.replace(/(\d+):(\d\d) (AM|PM)/g, (_, h, m, ap) => (h % 12 + (ap === 'PM' ? 12 : 0)) + ':' + m).replace(/ – /g, '–');
  /** → { cls: 'yes'|'wait', text } หรือ null ถ้าแอปไม่รู้ */
  function todayStatus(name, date) {
    const f = SDV.fish.find((x) => x.name === name);
    const a = L.availability(name, date);
    const known = f || a.kind !== 'other' || a.how;
    if (!known) return null;
    const time = f && f.time ? ' · ' + clock24(f.time) : '';
    if (a.state === 'always' || a.state === 'now') {
      const verb = { crop: 'ปลูกทัน', tree: 'ออกผลอยู่' }[a.kind] || 'หาได้';
      return { cls: 'yes', text: '✅ วันนี้' + verb + time + (a.kind === 'crop' && a.how ? ' · ' + a.how : a.last != null ? ' · ถึงวันที่ ' + a.last : '') };
    }
    if (a.state === 'wait') return { cls: 'wait', text: '⏳ ' + (/^ต้อง/.test(a.wait) ? a.wait : 'รอ ' + a.wait) + time };
    const from = L.seasonIndex(date.season);
    for (let i = 1; i <= 4; i++) {
      const s = L.SEASONS[(from + i) % 4];
      const weather = f && f.weather === 'rainy' ? 'rainy' : 'sunny';
      if (L.availability(name, Object.assign({}, date, { season: s.id, day: 1, weather })).state !== 'later') {
        return { cls: 'wait', text: '⏳ รอ' + (/^ฤดู/.test(s.name) ? '' : 'ฤดู') + s.name + (i === 4 ? 'ปีหน้า' : '') + (f && f.category === 'night-market' ? ' วันที่ 15–17' : '') + (weather === 'rainy' ? ' วันฝนตก' : '') };
      }
    }
    return null;
  }
  const statusHtml = (name, date) => { const s = todayStatus(name, date); return s ? '<p class="today-status ' + s.cls + '">' + E(s.text) + '</p>' : ''; };

  /** ปุ่มบนหน้าเว็บ: data-map="ชื่อของ" · data-map-shop="ร้าน" · data-goals */
  if (typeof document !== 'undefined') document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-map],[data-map-shop],[data-goals]');
    if (!b || b.closest('dialog')) return;
    if (b.dataset.map) openFor(b.dataset.map);
    else if (b.dataset.mapShop) openShops([b.dataset.mapShop], window.Shops.list.find((s) => s.id === b.dataset.mapShop).name);
    else openGoals();
  });

  window.GameMap = { spotsOf, shopSpots, monsterSpots, lackingAt, droppersOf, dropRows, mapHtml, monsterHtml, goalsHtml, todayStatus, statusHtml, mapBtn, monsterImg, openFor, openShops, openMonster, openGoals };
})();
