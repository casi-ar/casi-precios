// Herramienta para que Claude edite la lista de precios directamente (Supabase, con la clave de servicio).
// La clave está en supabase/.clave-servicio (archivo privado: NUNCA se sube a GitHub, está en .gitignore).
//
// Uso:
//   node herramientas/lista.mjs buscar <texto>            → productos que coinciden (SKU, descripción, categoría)
//   node herramientas/lista.mjs ver <SKU>                 → todos los datos de un producto
//   node herramientas/lista.mjs cambiar <SKU> campo=valor [campo=valor…] [--seco]
//        (números se guardan como número; true/false como sí/no; "null" borra el campo)
//   node herramientas/lista.mjs copia                     → copia completa de la lista en data/copias/ (antes de cambios grandes)
//
// Regla: precios, costos y márgenes sólo se cambian con el OK del dueño (mostrarle antes qué va a cambiar).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL_SB = 'https://alnudztgyaotiayuylod.supabase.co';
const archivoClave = path.join(RAIZ, 'supabase/.clave-servicio');
if (!fs.existsSync(archivoClave)) { console.error('Falta la clave de servicio en supabase/.clave-servicio'); process.exit(1); }
const CLAVE = fs.readFileSync(archivoClave, 'utf8').trim();
const H = { apikey: CLAVE, 'content-type': 'application/json', ...(CLAVE.startsWith('eyJ') ? { authorization: `Bearer ${CLAVE}` } : {}) };

const rest = async (ruta, opts = {}) => {
  const r = await fetch(`${URL_SB}/rest/v1/${ruta}`, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
};
const todos = async (tabla) => rest(`${tabla}?select=id,data,updated_at&limit=5000`);
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const valor = (v) => (v === 'null' ? null : v === 'true' ? true : v === 'false' ? false : /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v);
const PRECIO = /^(costo|margen|margenEsp|dolar|precio|moneda)$/;

const [, , cmd, ...args] = process.argv;
if (cmd === 'buscar') {
  const q = norm(args.join(' '));
  const filas = (await todos('productos')).filter((r) => norm(`${r.id} ${r.data.descripcion} ${r.data.categoria} ${r.data.linea}`).includes(q));
  for (const r of filas.slice(0, 60)) console.log(`${r.id.padEnd(9)} ${String(r.data.descripcion).slice(0, 70).padEnd(70)} ${r.data.descontinuado ? '[descontinuado]' : r.data.sinStock ? '[sin stock]' : ''}`);
  console.log(`${filas.length} producto(s)`);
} else if (cmd === 'ver') {
  const r = await rest(`productos?id=eq.${encodeURIComponent(args[0])}&select=id,data,updated_at`);
  console.log(r.length ? JSON.stringify(r[0], null, 2) : 'No existe ese SKU');
} else if (cmd === 'cambiar') {
  const [sku, ...pares] = args.filter((a) => a !== '--seco');
  const seco = args.includes('--seco');
  const r = await rest(`productos?id=eq.${encodeURIComponent(sku)}&select=id,data`);
  if (!r.length) { console.error('No existe ese SKU'); process.exit(1); }
  const antes = r[0].data, cambios = {};
  for (const p of pares) { const i = p.indexOf('='); if (i < 1) continue; cambios[p.slice(0, i)] = valor(p.slice(i + 1)); }
  const nuevo = { ...antes };
  for (const [k, v] of Object.entries(cambios)) { if (v === null) delete nuevo[k]; else nuevo[k] = v; }
  if (Object.keys(cambios).some((k) => PRECIO.test(k))) nuevo.actualizado = new Date().toISOString();
  for (const [k, v] of Object.entries(cambios)) console.log(`${sku} · ${k}: ${JSON.stringify(antes[k])} → ${JSON.stringify(v)}`);
  if (seco) { console.log('(prueba: no se guardó nada)'); process.exit(0); }
  await rest(`productos?id=eq.${encodeURIComponent(sku)}`, { method: 'PATCH', body: JSON.stringify({ data: nuevo, updated_at: new Date().toISOString() }), headers: { prefer: 'return=minimal' } });
  console.log('Guardado.');
} else if (cmd === 'copia') {
  const dir = path.join(RAIZ, 'data/copias'); fs.mkdirSync(dir, { recursive: true });
  const copia = {}; for (const t of ['productos', 'fuentes', 'actualizaciones', 'config']) copia[t] = await todos(t);
  const f = path.join(dir, `lista-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.json`);
  fs.writeFileSync(f, JSON.stringify(copia)); console.log(`Copia guardada: ${f} (${copia.productos.length} productos)`);
} else {
  console.log('Comandos: buscar <texto> · ver <SKU> · cambiar <SKU> campo=valor … [--seco] · copia');
}
