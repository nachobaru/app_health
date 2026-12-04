// Descarga el catálogo de ejercicios de wger (wger.de, datos con licencia
// CC-BY-SA / CC0) y lo guarda compacto en data/exercises.json.
// Lo ejecuta GitHub Actions (.github/workflows/wger.yml); también se puede
// lanzar a mano con `node scripts/fetch-wger.mjs` (Node 18+).
import { writeFileSync } from 'node:fs';

const API = 'https://wger.de/api/v2/exerciseinfo/?limit=200';
const ES = 4, EN = 2;
const MUSCLES = { 1: 'Bíceps', 2: 'Hombros', 3: 'Serrato', 4: 'Pecho', 5: 'Tríceps', 6: 'Abdomen', 7: 'Gemelos', 8: 'Glúteos', 9: 'Trapecio', 10: 'Cuádriceps', 11: 'Isquios', 12: 'Dorsales', 13: 'Braquial', 14: 'Oblicuos', 15: 'Sóleo' };
const CATS = { 10: 'Abdomen', 8: 'Brazos', 12: 'Espalda', 14: 'Gemelos', 15: 'Cardio', 11: 'Pecho', 9: 'Piernas', 13: 'Hombros' };
const EQUIP = { 1: 'Barra', 8: 'Banco', 12: 'Polea', 3: 'Mancuernas', 4: 'Esterilla', 9: 'Banco inclinado', 10: 'Kettlebell', 6: 'Barra de dominadas', 11: 'Banda elástica', 2: 'Barra Z', 5: 'Fitball', 7: 'Peso corporal' };

const strip = s => (s || '').replace(/<\/(p|li)>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const cut = (s, n = 600) => { if (s.length <= n) return s; const t = s.slice(0, n); const i = t.lastIndexOf('. '); return (i > n / 2 ? t.slice(0, i + 1) : t.replace(/\s+\S*$/, '') + '…'); };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

export function transform(all) {
  const out = new Map();
  for (const x of all) {
    const es = x.translations.find(t => t.language === ES);
    if (!es || !es.name?.trim()) continue;
    const m = x.muscles.map(m => m.id), m2 = x.muscles_secondary.map(m => m.id);
    const img = (x.images || []).find(i => i.is_main) || (x.images || [])[0];
    if (!img && !m.length) continue;                       // sin foto ni músculo: poco útil
    const n = cap(es.name.trim().replace(/\s+/g, ' '));
    const key = n.toLowerCase();
    const e = {
      id: x.id, n, c: x.category?.id ?? 0, m, m2,
      e: x.equipment.map(e => e.id),
      i: img ? img.image.replace(/^https?:\/\/wger\.de\/media\/exercise-images\//, '') : undefined,
      d: cut(strip(es.description)) || undefined,
      a: img?.license_author || undefined,
    };
    const prev = out.get(key);
    if (!prev || (!prev.i && e.i)) out.set(key, e);
  }
  return [...out.values()].sort((a, b) => a.n.localeCompare(b.n, 'es'));
}

async function main() {
  const all = [];
  for (let url = API; url;) {
    const r = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`wger ${r.status} en ${url}`);
    const j = await r.json();
    all.push(...j.results);
    url = j.next;
  }
  const ex = transform(all);
  if (ex.length < 100) throw new Error(`Solo ${ex.length} ejercicios: no se guarda`);
  const data = {
    source: 'wger.de (CC-BY-SA 4.0 / CC0)', imgBase: 'https://wger.de/media/exercise-images/',
    muscles: MUSCLES, cats: CATS, equip: EQUIP, ex,
  };
  writeFileSync('data/exercises.json', JSON.stringify(data));
  console.log(`data/exercises.json: ${ex.length} ejercicios, ${ex.filter(e => e.i).length} con imagen`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
