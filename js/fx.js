/* เอฟเฟกต์บรรยากาศเคลื่อนไหวทั้งหน้าจอ (ไม่บังการกด — pointer-events: none)
 *   ฤดูใบไม้ผลิ → กลีบซากุระปลิว
 *   ฤดูร้อน     → เกสร/แสงหิ่งห้อยลอยขึ้น (สว่างขึ้นตอนกลางคืน)
 *   ฤดูใบไม้ร่วง → ใบไม้ร่วง
 *   ฤดูหนาว     → หิมะโปรย
 *   ฝนตก        → เส้นฝนเอียง (ใช้แทนเอฟเฟกต์ฤดู)
 * เคารพ prefers-reduced-motion: ถ้าผู้ใช้ขอลดการเคลื่อนไหว จะไม่สร้างอนุภาคเลย */
(function () {
  'use strict';
  const layer = document.getElementById('fx');
  if (!layer) return;

  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let lastKey = '';

  /** สุ่มแบบ deterministic — อนุภาคจัดวางเหมือนเดิมทุกครั้งที่เปลี่ยนฤดู/อากาศกลับมา */
  function makeRand(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function between(rand, a, b) {
    return a + (b - a) * rand();
  }
  function px(n) { return n.toFixed(1) + 'px'; }
  function pct(n) { return n.toFixed(1) + '%'; }

  function spawn(kind, count, seed, make) {
    const rand = makeRand(seed);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'fx-p fx-' + kind;
      const cfg = make(rand, i);
      Object.keys(cfg).forEach((k) => el.style.setProperty(k, cfg[k]));
      frag.appendChild(el);
    }
    layer.appendChild(frag);
  }

  function petals() {
    spawn('petal', 15, 1101, (r) => {
      const dur = between(r, 11, 19);
      const s = between(r, 7, 12);
      return {
        '--x': pct(between(r, -4, 102)),
        '--s': px(s),
        '--dur': dur.toFixed(2) + 's',
        '--delay': (-r() * dur).toFixed(2) + 's',
        '--wind': px(between(r, 6, 22) * window.innerWidth / 100),
        '--sway': px(between(r, 18, 42)),
        '--sway-dur': between(r, 2.4, 4.6).toFixed(2) + 's',
        '--rot': Math.round(between(r, 200, 420)) + 'deg',
      };
    });
  }

  function fireflies() {
    spawn('glow', 16, 2207, (r) => {
      const dur = between(r, 16, 30);
      const s = between(r, 5, 11);
      return {
        '--x': pct(between(r, 2, 98)),
        '--s': px(s),
        '--dur': dur.toFixed(2) + 's',
        '--delay': (-r() * dur).toFixed(2) + 's',
        '--wind': px(between(r, -10, 10) * window.innerWidth / 100),
        '--sway': px(between(r, 14, 34)),
        '--sway-dur': between(r, 2.2, 4.2).toFixed(2) + 's',
        '--rot': '0deg',
      };
    });
  }

  function leaves() {
    spawn('leaf', 15, 3313, (r) => {
      const dur = between(r, 10, 17);
      const s = between(r, 10, 16);
      return {
        '--x': pct(between(r, -6, 102)),
        '--s': px(s),
        '--dur': dur.toFixed(2) + 's',
        '--delay': (-r() * dur).toFixed(2) + 's',
        '--wind': px(between(r, 4, 18) * window.innerWidth / 100),
        '--sway': px(between(r, 22, 46)),
        '--sway-dur': between(r, 2.2, 4.0).toFixed(2) + 's',
        '--rot': Math.round(between(r, 240, 520)) + 'deg',
      };
    });
  }

  function snow() {
    spawn('snow', 28, 4409, (r) => {
      const dur = between(r, 12, 24);
      const s = between(r, 3, 7);
      return {
        '--x': pct(between(r, -2, 102)),
        '--s': px(s),
        '--dur': dur.toFixed(2) + 's',
        '--delay': (-r() * dur).toFixed(2) + 's',
        '--wind': px(between(r, -4, 8) * window.innerWidth / 100),
        '--sway': px(between(r, 10, 28)),
        '--sway-dur': between(r, 2.8, 5.2).toFixed(2) + 's',
        '--rot': '0deg',
      };
    });
  }

  function rain() {
    spawn('rain', 26, 5501, (r) => {
      const dur = between(r, 0.7, 1.25);
      return {
        '--x': pct(between(r, -6, 104)),
        '--s': px(between(r, 16, 30)),
        '--dur': dur.toFixed(2) + 's',
        '--delay': (-r() * dur).toFixed(2) + 's',
        '--wind': px(between(r, 4, 9) * window.innerWidth / 100),
      };
    });
  }

  function build(season, weather) {
    layer.innerHTML = '';
    if (REDUCED) return;
    if (weather === 'rainy') return rain();
    if (season === 'spring') return petals();
    if (season === 'summer') return fireflies();
    if (season === 'fall') return leaves();
    return snow();
  }

  window.Fx = {
    /** เรียกทุกครั้งที่ฤดู/อากาศ/ช่วงเวลาเปลี่ยน — สร้างอนุภาคใหม่เฉพาะเมื่อค่าเปลี่ยนจริง */
    apply(season, weather, tod) {
      layer.dataset.tod = tod || 'day';
      // ฝนตก = แสดงเฉพาะเส้นฝน (ไม่ผสมกับอนุภาคฤดู)
      const key = weather === 'rainy' ? 'rain' : season;
      if (key === lastKey) return;
      lastKey = key;
      build(season, weather);
    },
  };
})();
