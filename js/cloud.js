/* เซฟบนคลาวด์ (Supabase): สร้างหรือเปิดเซฟด้วยรหัส → บันทึกอัตโนมัติ (ไม่มีล็อกอิน)
   ข้อมูลในเครื่อง (Store) ยังเป็นตัวหลัก แอปจึงใช้ออฟไลน์ได้ และส่งขึ้นคลาวด์เมื่อมีเน็ต */
(function () {
  'use strict';

  // สองค่านี้เปิดเผยได้: เข้าถึงเซฟได้ผ่านฟังก์ชันที่ต้องใช้รหัสเซฟเท่านั้น ดู supabase/stardew_saves.sql
  const SB_URL = 'https://cpcpysmaubxujdvtwile.supabase.co';
  const SB_KEY = 'sb_publishable_IVfdgYAWxgjp5kOb1M0nXA_TxkBU7Fz';
  const META_KEY = 'sdv-companion:cloud';
  const LIST_KEY = 'sdv-companion:cloud-saves';
  const PUSH_DELAY = 1500;
  const RETRY_DELAY = 30000;
  const TIMEOUT = 12000;

  const enabled = typeof location !== 'undefined' && /^https?:$/.test(location.protocol);

  // ---------- ติดต่อเซิร์ฟเวอร์ ----------
  async function rpc(fn, args) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
      const res = await fetch(SB_URL + '/rest/v1/rpc/stardew_save_' + fn, {
        method: 'POST',
        headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
        signal: ctl.signal,
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw Object.assign(new Error((body && body.message) || 'คลาวด์ตอบกลับผิดพลาด (' + res.status + ')'), { code: body && body.code });
      return body;
    } finally { clearTimeout(t); }
  }
  let api = {
    get: (id) => rpc('get', { p_id: id }),
    insert: (name, data) => rpc('create', { p_name: name, p_data: data }),
    /** null = rev ไม่ตรง (อีกเครื่องบันทึกไปแล้ว) หรือเซฟถูกลบ */
    update: (id, rev, data) => rpc('update', { p_id: id, p_rev: rev, p_data: data }),
    rename: (id, name) => rpc('rename', { p_id: id, p_name: name }),
    remove: (id) => rpc('delete', { p_id: id }),
  };

  // ---------- สถานะ ----------
  // meta = เซฟที่เครื่องนี้เลือกอยู่ {id, name, rev, dirty, syncedAt}
  // saves = เซฟที่เครื่องนี้รู้รหัส [{id, name, date, updated_at}]
  let meta = readMeta();
  let saves = readSaves();
  let conflict = null;   // แถวบนคลาวด์ที่ใหม่กว่า ขณะที่เครื่องนี้ก็มีของที่ยังไม่ได้ส่ง
  let status = 'idle';   // idle | saving | error
  let message = '';
  let seq = 0;           // เพิ่มทุกครั้งที่ข้อมูลในเครื่องเปลี่ยน
  let applying = false;
  let lastSent = null;
  let timer = null;
  const subs = [];

  function readMeta() {
    try {
      const m = JSON.parse(localStorage.getItem(META_KEY));
      return m && m.id ? m : null;
    } catch (e) { return null; }
  }
  function setMeta(m) {
    meta = m;
    try {
      if (m) localStorage.setItem(META_KEY, JSON.stringify(m));
      else localStorage.removeItem(META_KEY);
    } catch (e) { console.warn('[cloud] meta', e); }
  }
  function readSaves() {
    try {
      const a = JSON.parse(localStorage.getItem(LIST_KEY));
      return Array.isArray(a) ? a.filter((s) => s && s.id) : [];
    } catch (e) { return []; }
  }
  function setSaves(a) {
    saves = a;
    try { localStorage.setItem(LIST_KEY, JSON.stringify(a)); } catch (e) { console.warn('[cloud] list', e); }
  }
  function remember(row, date) {
    const s = { id: row.id, name: row.name, date, updated_at: row.updated_at };
    setSaves(saves.some((x) => x.id === s.id) ? saves.map((x) => (x.id === s.id ? s : x)) : saves.concat(s));
  }
  const forget = (id) => setSaves(saves.filter((s) => s.id !== id));
  const patchMeta = (p) => setMeta(Object.assign({}, meta, p));
  const changed = () => subs.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
  function setStatus(s, msg) { status = s; message = msg || ''; changed(); }
  const notify = (msg) => { if (typeof document !== 'undefined') window.UI.toast(msg); };

  function errorText(e) {
    const code = e && e.code;
    if (code === '42P01' || code === 'PGRST202' || code === '42501') return 'คลาวด์ยังไม่พร้อม: ยังไม่ได้รันไฟล์ supabase/stardew_saves.sql';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'ออฟไลน์อยู่ จะส่งขึ้นคลาวด์เมื่อมีเน็ต';
    if ((e && e.name === 'AbortError') || /failed to fetch|load failed|networkerror/i.test((e && e.message) || '')) return 'เชื่อมต่อคลาวด์ไม่ได้ จะลองใหม่ให้เอง';
    return (e && e.message) || 'เชื่อมต่อคลาวด์ไม่ได้';
  }

  // jsonb สลับลำดับ key ได้ จึงเทียบแบบเรียง key ก่อน
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
    return JSON.stringify(v);
  }
  const localData = () => JSON.parse(window.Store.exportJSON());
  const blankData = () => JSON.parse(window.Store.blankJSON());

  // งานที่คุยกับเซิร์ฟเวอร์ทำทีละงานเสมอ
  let queue = Promise.resolve();
  function guard(fn) {
    const p = queue.then(async () => {
      try { return await fn(); } catch (e) {
        console.warn('[cloud]', e);
        setStatus('error', errorText(e));
        if (meta && meta.dirty) schedule(RETRY_DELAY);
        throw e;
      }
    });
    queue = p.catch(() => {});
    return p;
  }

  function applyRow(row) {
    applying = true;
    try { window.Store.importJSON(JSON.stringify(row.data)); } finally { applying = false; }
    conflict = null;
    setMeta({ id: row.id, name: row.name, rev: row.rev, dirty: false, syncedAt: row.updated_at });
    remember(row, row.data.date);
  }
  function detach() {
    clearTimeout(timer);
    conflict = null;
    lastSent = null;
    setMeta(null);
  }
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(sync, ms == null ? PUSH_DELAY : ms);
  }

  /** false = rev บนคลาวด์ไม่ตรงแล้ว ต้องอ่านใหม่ */
  async function push() {
    const at = seq;
    const data = localData();
    lastSent = stable(data);
    const row = await api.update(meta.id, meta.rev, data);
    if (!row) return false;
    patchMeta({ rev: row.rev, syncedAt: row.updated_at, dirty: seq !== at });
    remember(row, data.date);
    if (meta.dirty) schedule();
    return true;
  }

  /** เทียบเครื่องนี้กับคลาวด์: ดึงของใหม่ ส่งของที่ค้าง หรือแจ้งว่าชนกัน */
  async function syncNow() {
    if (!meta) return;
    if (meta.dirty) setStatus('saving');
    for (let i = 0; i < 3; i++) {
      const row = await api.get(meta.id);
      if (!row) {
        forget(meta.id);
        detach();
        setStatus('idle');
        notify('เซฟนี้ถูกลบไปแล้ว ข้อมูลในเครื่องนี้ยังอยู่');
        return;
      }
      if (row.name !== meta.name) { patchMeta({ name: row.name }); remember(row, row.data.date); }
      if (row.rev !== meta.rev) {
        const cloud = stable(row.data);
        const same = cloud === stable(localData());
        if (meta.dirty && (same || cloud === lastSent)) {
          // ส่งถึงแล้วแต่คำตอบหายกลางทาง: ของบนคลาวด์คือของเครื่องนี้เอง
          patchMeta({ rev: row.rev, syncedAt: row.updated_at, dirty: !same });
        } else if (meta.dirty) {
          conflict = row;
          setStatus('idle');
          return;
        } else {
          applyRow(row);
          notify('โหลดข้อมูลล่าสุดจากคลาวด์แล้ว');
        }
      }
      conflict = null;
      if (!meta.dirty || await push()) break;
    }
    setStatus('idle');
  }
  const sync = () => guard(syncNow).catch(() => {});

  /** ส่งของที่ค้างให้หมดก่อนเปลี่ยนเซฟ: คืน true เมื่อไม่มีอะไรค้าง */
  async function flush() {
    clearTimeout(timer);
    if (meta && meta.dirty) await sync();
    return !meta || !meta.dirty;
  }

  const cleanName = (n) => String(n || '').trim().slice(0, 40) || 'ฟาร์มของฉัน';

  /** รับรหัสที่พิมพ์เอง (ตัวเล็กได้) หรือลิงก์เซฟ: คืนรหัส 4 ตัว หรือ '' */
  function parseCode(text) {
    const c = String(text || '').trim().split('/').pop().toUpperCase().replace(/[^A-Z0-9]/g, '');
    return c.length === 4 ? c : '';
  }

  const Cloud = {
    enabled,
    parseCode,
    linkOf: (id) => location.origin + location.pathname + '#/db/cloud/' + id,
    get saves() { return saves; },
    get active() { return meta; },
    get conflict() { return conflict; },
    get status() { return status; },
    get message() { return message; },
    /** มีข้อมูลในเครื่องที่ยังไม่อยู่ในเซฟไหนเลย */
    get unsaved() {
      if (meta) return !!meta.dirty;
      const a = localData();
      const b = blankData();
      return ['checks', 'counters', 'gifts', 'date'].some((k) => stable(a[k]) !== stable(b[k]));
    },
    on(fn) { subs.push(fn); },
    sync, flush,
    /** อ่านรายละเอียดล่าสุดของทุกเซฟที่เครื่องนี้รู้จัก */
    refresh: () => guard(async () => {
      for (const s of saves.slice()) {
        const row = await api.get(s.id);
        if (row) remember(row, row.data.date);
        else if (!meta || meta.id !== s.id) forget(s.id);
      }
      setStatus('idle');
    }),
    open: (id) => guard(async () => {
      const row = await api.get(id);
      if (!row) { forget(id); throw new Error('ไม่พบเซฟนี้ รหัสอาจผิดหรือเซฟถูกลบไปแล้ว'); }
      clearTimeout(timer);
      applyRow(row);
      setStatus('idle');
    }),
    /** blank = เริ่มเซฟเปล่า, ไม่งั้นใช้ข้อมูลที่อยู่ในเครื่องตอนนี้ */
    create: (name, blank) => guard(async () => {
      const at = seq;
      const data = blank ? blankData() : localData();
      const row = await api.insert(cleanName(name), data);
      clearTimeout(timer);
      if (blank) applyRow(Object.assign({ data }, row));
      else {
        conflict = null;
        setMeta({ id: row.id, name: row.name, rev: row.rev, dirty: seq !== at, syncedAt: row.updated_at });
        remember(row, data.date);
        if (meta.dirty) schedule();
      }
      setStatus('idle');
    }),
    rename: (id, name) => guard(async () => {
      const n = cleanName(name);
      await api.rename(id, n);
      if (meta && meta.id === id) patchMeta({ name: n });
      setSaves(saves.map((s) => (s.id === id ? Object.assign({}, s, { name: n }) : s)));
      setStatus('idle');
    }),
    remove: (id) => guard(async () => {
      await api.remove(id);
      if (meta && meta.id === id) detach();
      forget(id);
      setStatus('idle');
    }),
    /** เลิกผูกเครื่องนี้กับเซฟ (เซฟบนคลาวด์ยังอยู่) */
    close: () => guard(async () => { detach(); setStatus('idle'); }),
    resolve: (keep) => guard(async () => {
      if (!meta || !conflict) return;
      const row = await api.get(meta.id);
      if (row && keep === 'cloud') { applyRow(row); setStatus('idle'); return; }
      conflict = null;
      if (row) patchMeta({ rev: row.rev, dirty: true });
      await syncNow();
    }),
    _useApi(fake) { api = fake; },
  };
  window.Cloud = Cloud;

  // ---------- บันทึกอัตโนมัติ ----------
  window.Store.on('*', () => {
    if (applying) return;
    seq++;
    if (!meta) return;
    if (!meta.dirty) patchMeta({ dirty: true });
    if (!conflict) schedule();
    changed();
  });

  if (!enabled || typeof document === 'undefined') return;

  document.addEventListener('visibilitychange', () => {
    if (!meta || conflict) return;
    if (document.visibilityState === 'visible') sync();
    else flush();
  });
  window.addEventListener('online', () => { if (meta && !conflict) sync(); });

  /** เรียกครั้งเดียวหลังแอปวาดหน้าแรกแล้ว */
  Cloud.boot = () => { if (meta) sync(); };
})();
