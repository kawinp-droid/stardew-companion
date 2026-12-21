/* ตารางเดินของชาวเมือง — แตะการ์ดในหน้า #/db/npc แล้วเปิดเป็นหน้าต่าง ข้อมูลจาก data/schedules.js */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const SEASON = {};
  L.SEASONS.forEach((s) => { SEASON[s.id] = s.name; });
  const FEST = { DesertFestival: ['spring', 15, 17, 'Desert Festival'], TroutDerby: ['summer', 20, 21, 'Trout Derby'], SquidFest: ['winter', 12, 13, 'SquidFest'] };
  const MAIL = { ccVault: 'ซ่อมรถบัสแล้ว', saloonSportsRoom: 'ห้องเกมใน Saloon เปิดแล้ว', beachBridgeFixed: 'ซ่อมสะพานชายหาดแล้ว', shanePK: 'ผ่านเหตุการณ์พิเศษของ Shane แล้ว' };
  const MAIL_NO = { ccVault: 'ยังไม่ซ่อมรถบัส', saloonSportsRoom: 'ห้องเกมใน Saloon ยังไม่เปิด', beachBridgeFixed: 'ยังไม่ซ่อมสะพานชายหาด', shanePK: 'ยังไม่ผ่านเหตุการณ์พิเศษของ Shane' };
  // คนที่เกมไม่มีตารางเดิน
  const STAY = { wizard: 'อยู่ในหอคอยพ่อมดทั้งวัน (ป่า Cindersap)', dwarf: 'อยู่ในเหมืองทั้งวัน (ชั้นทางเข้า หลังหินก้อนใหญ่)', krobus: 'อยู่ในท่อระบายน้ำทั้งวัน' };

  const npcName = (id) => { const n = SDV.npcs.find((x) => x.id === id); return n ? n.name : id; };

  /** ตารางหนึ่งคีย์ → [{ conds: [เงื่อนไข], steps }] แตกตามเงื่อนไขของเกม */
  function expand(data, key, season, conds) {
    conds = conds || [];
    if (key === 'season') key = data[season] ? season : 'spring';
    if (key === 'NO_SCHEDULE') return [{ conds, steps: [] }];
    let list = data[key];
    if (!list) return key === 'spring' ? [] : expand(data, 'spring', season, conds);
    const out = [];
    if (list[0] && list[0].not) {
      const who = list[0].not.map((x) => npcName(x[0])).join(' หรือ ');
      const h = list[0].not[0][1];
      out.push(...expand(data, 'spring', season, conds.concat('ถ้ามีตั้งแต่ ' + h + ' หัวใจกับ ' + who)));
      conds = conds.concat('ถ้ายังไม่ถึง ' + h + ' หัวใจกับ ' + who);
      list = list.slice(1);
    }
    if (list[0] && list[0].mail) {
      const m = list[0].mail;
      out.push(...expand(data, list[1].go, season, conds.concat(MAIL_NO[m])));
      conds = conds.concat(MAIL[m]);
      list = list.slice(2);
    }
    if (list[0] && list[0].go) return out.concat(expand(data, list[0].go, season, conds));
    return out.concat([{ conds, steps: list }]);
  }

  /** ตารางของวันนั้น ตามลำดับที่เกมเลือก (ยังไม่แต่งงาน) → { label, list } */
  function forDate(data, date) {
    const wd = DAYS[L.weekdayIndex(date.day)];
    const s = date.season;
    const has = (k) => !!data[k];
    /** คีย์ฐาน + คีย์ตามหัวใจ <ฐาน>_<n> */
    const hearts = (base) => {
      const hs = Object.keys(data).filter((k) => k.startsWith(base + '_') && /^\d+$/.test(k.slice(base.length + 1))).map((k) => +k.slice(base.length + 1)).sort((a, b) => b - a);
      return hs;
    };
    const chain = (base, i, conds) => {
      let out = [];
      const hs = hearts(base);
      hs.forEach((h) => { out = out.concat(expand(data, base + '_' + h, s, conds.concat('ถ้ามีตั้งแต่ ' + h + ' หัวใจกับคนนี้'))); });
      if (has(base)) return out.concat(expand(data, base, s, hs.length ? conds.concat('ถ้ายังไม่ถึง ' + hs[hs.length - 1] + ' หัวใจกับคนนี้') : conds));
      return hs.length ? out.concat(pick(i + 1, conds.concat('ถ้ายังไม่ถึง ' + hs[hs.length - 1] + ' หัวใจกับคนนี้'))) : null;
    };
    const steps = [
      (c) => {
        for (const f of Object.keys(FEST)) {
          const x = FEST[f];
          if (x[0] !== s || date.day < x[1] || date.day > x[2]) continue;
          const k = [f + '_' + (date.day - x[1] + 1), f].find(has);
          if (k) return expand(data, k, s, c);
        }
        return null;
      },
      (c) => (has(s + '_' + date.day) ? expand(data, s + '_' + date.day, s, c) : null),
      (c, i) => chain(String(date.day), i, c),
      (c, i) => (has('bus') ? expand(data, 'bus', s, c.concat(MAIL.ccVault)).concat(pick(i + 1, c.concat(MAIL_NO.ccVault))) : null),
      (c) => {
        if (date.weather !== 'rainy' || !has('rain')) return null;
        const r = expand(data, 'rain', s, has('rain2') ? c.concat('ฝนตก แบบที่ 1 (โอกาสครึ่งหนึ่ง)') : c);
        return has('rain2') ? r.concat(expand(data, 'rain2', s, c.concat('ฝนตก แบบที่ 2 (โอกาสครึ่งหนึ่ง)'))) : r;
      },
      (c, i) => chain(s + '_' + wd, i, c),
      (c, i) => chain(wd, i, c),
      (c) => (has(s) ? expand(data, s, s, c) : null),
      (c) => (has('spring_' + wd) ? expand(data, 'spring_' + wd, s, c) : null),
      (c) => (has('spring') ? expand(data, 'spring', s, c) : null),
    ];
    function pick(i, conds) {
      for (; i < steps.length; i++) { const r = steps[i](conds, i); if (r && r.length) return r; }
      return [];
    }
    return merge(pick(0, []));
  }

  /** เงื่อนไขต่างกันแต่เดินเหมือนกันหมด → เหลือแบบเดียวไม่ต้องบอกเงื่อนไข */
  function merge(list) {
    if (list.length > 1 && new Set(list.map((v) => JSON.stringify(v.steps))).size === 1) return [{ conds: [], steps: list[0].steps }];
    return list;
  }

  function time(t) {
    const h = Math.floor(t / 100);
    return String(h % 24).padStart(2, '0') + ':' + String(t % 100).padStart(2, '0');
  }
  function placeText(i) {
    if (i < 0) return '<b>กลับไปนอน</b>';
    const p = SDV.schedules.places[i];
    return '<b>' + E(p[0]) + '</b>' + (p[1] ? '<span class="sch-spot">' + E(p[1]) + '</span>' : '');
  }
  function stepsHtml(steps) {
    if (!steps.length) return '<p class="muted small">อยู่บ้านทั้งวัน</p>';
    return '<ol class="sch">' + steps.map((s) => {
      const alt = s[4] === undefined ? '' : (s[4] < 0 ? '' : '<span class="sch-alt">ถ้าที่นี่ยังไม่เปิดหรือปิดไปแล้ว: ' + E(SDV.schedules.places[s[4]].join(' · ')) + '</span>');
      return '<li><span class="sch-t">' + (s[0] ? time(s[0]) : 'ตื่นมา') + '</span><span class="sch-p">' + placeText(s[1]) +
        (s[2] && s[1] >= 0 ? '<span class="sch-act">' + E(s[2]) + '</span>' : '') + (s[3] ? '<span class="sch-act">ถึงตอนนี้พอดี</span>' : '') + alt + '</span></li>';
    }).join('') + '</ol>';
  }
  function variantsHtml(list) {
    return list.map((v) => (v.conds.length ? '<p class="sch-cond">' + E(v.conds.join(' · ')) + '</p>' : '') + stepsHtml(v.steps)).join('');
  }

  /** ชื่อวันของคีย์ในเกม */
  function keyLabel(k, data) {
    if (k === 'GreenRain') return 'วันฝนเขียว (ปีแรก)';
    if (k === 'rain') return 'วันฝนตก' + (data.rain2 ? ' แบบที่ 1' : '');
    if (k === 'rain2') return 'วันฝนตก แบบที่ 2';
    if (k === 'bus') return 'วันปกติ หลังซ่อมรถบัส';
    let m = k.match(/^(DesertFestival|TroutDerby|SquidFest)(?:_(\d))?$/);
    if (m) { const f = FEST[m[1]]; return f[3] + ' ' + SEASON[f[0]] + ' ' + (m[2] ? f[1] + +m[2] - 1 : f[1] + '–' + f[2]); }
    m = k.match(/^(?:(spring|summer|fall|winter)_)?(\d+|Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/);
    if (m) return /^\d/.test(m[2]) ? (m[1] ? SEASON[m[1]] + ' วันที่ ' + m[2] : 'วันที่ ' + m[2] + ' ของทุกฤดู') : 'วัน' + L.WEEKDAYS[DAYS.indexOf(m[2])] + (m[1] ? ' ฤดู' + SEASON[m[1]] : '');
    if (k === 'spring') {
      const own = ['summer', 'fall', 'winter'].filter((s) => data[s]);
      return 'วันปกติ' + (own.length ? ' ฤดู' + ['spring', 'summer', 'fall', 'winter'].filter((s) => own.indexOf(s) < 0).map((s) => SEASON[s].replace('ฤดู', '')).join(', ') : '');
    }
    if (SEASON[k]) return 'วันปกติ ฤดู' + SEASON[k].replace('ฤดู', '');
    return '';
  }
  const JOB = { penny: 'วันอังคาร, พุธ, ศุกร์', maru: 'วันอังคาร, พฤหัสบดี', harvey: 'วันอังคาร, พฤหัสบดี' };

  /** ตารางอื่น ๆ ทั้งหมด [{ labels, list }] รวมวันที่เดินเหมือนกันไว้ด้วยกัน */
  function others(id, data, married, now) {
    const rank = (k) => (SEASON[k] || k === 'bus' ? 0 : /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(k) ? 1 : /^[a-z]+_(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(k) ? 2 : /^rain/.test(k) ? 3 : /^\d+$/.test(k) ? 4 : /^[a-z]+_\d+$/.test(k) ? 5 : 6);
    const rows = [];
    Object.keys(data).filter((k) => k.startsWith('marriage') === married).map((k) => ({ k, base: married ? k.replace(/^marriage_?/, '') : k }))
      .sort((a, b) => rank(a.base) - rank(b.base) || order(a.base) - order(b.base))
      .forEach(({ k, base }) => {
        const label = base === 'Job' ? JOB[id] + ' (วันทำงาน)' : keyLabel(base, married ? {} : data);
        if (!label) return; // คีย์ย่อยที่ถูกเรียกจากคีย์อื่น หรือคีย์ตามหัวใจ
        let list = [];
        const season = (base.match(/^(spring|summer|fall|winter)/) || [now])[0];
        if (!married && data[base + '_6']) list = expand(data, base + '_6', season, ['ถ้ามีตั้งแต่ 6 หัวใจกับคนนี้']).concat(expand(data, k, season, ['ถ้ายังไม่ถึง 6 หัวใจกับคนนี้']));
        else list = expand(data, k, season);
        list = merge(list);
        const sig = JSON.stringify(list);
        const same = rows.find((r) => r.sig === sig);
        if (same) same.labels.push(label); else rows.push({ sig, labels: [label], list });
      });
    return rows;
  }
  function order(k) {
    const s = ['spring', 'summer', 'fall', 'winter'].findIndex((x) => k.startsWith(x));
    const d = DAYS.indexOf(k.slice(-3));
    const n = +(k.match(/\d+$/) || [0])[0];
    return (s < 0 ? 0 : s) * 100 + (d < 0 ? n : d);
  }
  function rowsHtml(rows) {
    return rows.map((r) => '<details class="use-item"><summary><span class="use-title"><b>' + E(r.labels.join(' / ')) + '</b></span></summary><div class="use-body">' + variantsHtml(r.list) + '</div></details>').join('');
  }
  function sectionHtml(id, data, date) {
    const today = forDate(data, date);
    const married = others(id, data, true, date.season);
    return '<div class="sch-today">' + variantsHtml(today) + '</div>' +
      '<h3 class="sch-h">วันอื่น ๆ</h3>' + rowsHtml(others(id, data, false, date.season)) +
      (married.length ? '<h3 class="sch-h">ถ้าแต่งงานกับคุณแล้ว</h3><p class="fine tight">วันที่ไม่อยู่ในนี้ รวมถึงวันฝนตก จะอยู่ที่ฟาร์ม</p>' + rowsHtml(married) : '');
  }

  function dialogHtml(id) {
    const n = SDV.npcs.find((x) => x.id === id);
    const date = Store.date;
    const S = SDV.schedules.npc;
    const cal = (SDV.calendar.seasons.find((x) => x.id === date.season) || {}).festivals || [];
    const fest = cal.find((f) => date.day >= f.startDay && date.day <= f.endDay);
    const gifts = (title, list, cls) => (list && list.length ? '<div class="label-sm">' + title + '</div><div class="chips">' + list.map((g) => '<span class="chip' + cls + '">' + UI.wimg('item', g, 'wiki-chip', 20) + E(g) + '</span>').join('') + '</div>' : '');
    let body;
    if (id === 'leo') body = '<h3 class="sch-h">ตอนอยู่เกาะ Ginger</h3>' + sectionHtml(id, S.leo, date) + '<h3 class="sch-h">หลังย้ายมาอยู่ในเมือง</h3>' + sectionHtml(id, S.leomainland, date);
    else if (S[id]) body = sectionHtml(id, S[id], date);
    else body = '<div class="sch-today"><p>' + E(STAY[id] || 'เกมไม่มีตารางเดินของคนนี้') + '</p></div>';
    return '<div class="use-dlg-in"><div class="use-dlg-head">' + UI.wimg('npc', id, 'use-dlg-img', 64) +
      '<div class="use-title"><h2 id="use-dlg-title">' + E(n.name) + ' <span class="muted small">' + E(n.nameTh) + '</span></h2><span class="muted small">🎂 ' + E(L.birthdayText(n.birthday)) + ' · 📍 ' + E(n.address || '-') + '</span></div>' +
      '<button type="button" class="use-dlg-x" data-dlg-close aria-label="ปิด">✕</button></div>' +
      '<h3 class="sch-h">วันนี้อยู่ไหน <span class="muted small">' + E(L.weekdayName(date) + ' ' + date.day + ' ' + SEASON[date.season] + (date.weather === 'rainy' ? ' · ฝนตก' : '')) + '</span></h3>' +
      (fest ? '<p class="sch-cond">🎪 วันนี้มี ' + E(fest.name) + ' ช่วงเทศกาลชาวเมืองอาจไปอยู่ที่งานแทน</p>' : '') +
      (id === 'kent' ? '<p class="sch-cond">Kent กลับมาอยู่เมืองตอนเริ่มปีที่ 2</p>' : '') +
      body +
      (S[id] ? '<p class="fine">เวลาส่วนใหญ่คือตอนเริ่มออกเดิน อาจไปถึงช้ากว่านี้เล็กน้อย</p>' : '') +
      gifts('❤️ ชอบที่สุด', n.loves, ' love-chip') + gifts('💚 ชอบ', n.likes, '') + '</div>';
  }

  /** วันนี้อยู่ไหน แบบบรรทัดเดียว: 3 จุดแรกที่ต่างกัน → { text, vary } */
  function brief(id, date) {
    const data = SDV.schedules.npc[id];
    if (!data) return { text: STAY[id] || '', vary: false };
    const list = forDate(data, date);
    if (!list.length) return { text: '', vary: false };
    const steps = list[0].steps;
    if (!steps.length) return { text: 'อยู่บ้านทั้งวัน', vary: list.length > 1 };
    const out = [];
    let last = '';
    steps.forEach((s) => {
      if (s[1] < 0) return;
      const place = SDV.schedules.places[s[1]][0];
      if (place !== last) out.push((s[0] ? time(s[0]) + ' ' : '') + place);
      last = place;
    });
    return { text: out.slice(0, 3).join(' → ') + (out.length > 3 ? ' …' : ''), vary: list.length > 1 };
  }

  window.Schedule = { brief, forDate, expand, dialogHtml, bindCards: (root) => window.Guide.bindDialog(root, 'data-npc-card', dialogHtml) };
})();
