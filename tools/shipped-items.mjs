/**
 * แปลง id ใน collections.json (itemsShipped 154 ชิ้น) เป็นชื่อ + path รูปในชุดข้อมูลต้นทาง
 * ใช้ร่วมกันโดย build-data.mjs และ fetch-dataset-images.mjs
 *
 * id ในชุดข้อมูลชนกันข้ามหมวดได้ (เช่น 16 = Wild Horseradish และเป็น id ของ achievement ด้วย)
 * จึงอ่านเฉพาะไฟล์ "ของที่ส่งขายได้" ตามลำดับนี้ เจอไฟล์ไหนก่อนใช้ไฟล์นั้น
 */
import fs from 'node:fs';
import path from 'node:path';

const FILES = ['forageables', 'crops', 'trees', 'artisan-goods', 'animals', 'minerals', 'artifacts', 'fish', 'cooking'];
const SKIP = new Set([
  'achievements', 'hats', 'professions', 'secret-notes', 'weapons', 'weapon-stats', 'footwear', 'quests', 'bundles',
  'golden-walnuts', 'rings', 'special-orders', 'rarecrows', 'furniture', 'buildings', 'collections',
]);

export function resolveShipped(srcDir) {
  const load = (n) => JSON.parse(fs.readFileSync(path.join(srcDir, n + '.json'), 'utf8'));
  const rest = fs.readdirSync(srcDir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
    .filter((f) => !FILES.includes(f) && !SKIP.has(f)).sort();
  const found = new Map();
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    if (o.id && o.name) {
      const id = String(o.id);
      const cur = found.get(id);
      if (!cur) found.set(id, { name: o.name, image: o.image || null });
      else if (!cur.image && o.image && o.name === cur.name) cur.image = o.image;
    }
    Object.values(o).forEach(walk);
  };
  FILES.concat(rest).forEach((f) => walk(load(f)));
  return load('collections').itemsShipped.map((id) => {
    const hit = found.get(String(id));
    if (!hit) throw new Error('ไม่พบชื่อของ shipped id ' + id);
    return { id: String(id), ...hit };
  });
}
