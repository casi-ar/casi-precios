/* Prueba la lista con una base de mentira en memoria: qué pasa si se corta la conexión, si falla un guardado, etc. No toca Supabase ni casi.ar.
   Uso: node pruebas/lista.mjs [carpeta para capturas] */
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';
const RAIZ = path.resolve(import.meta.dirname, '..'), esperar = (ms) => new Promise((r) => setTimeout(r, ms)), CAP = process.argv[2];
const FALSO = `(()=>{const B=window.B={corte:{},lecturas:0,canales:[],post:[],db:{productos:{'GUA-001':{codigo:'GUA-001',descripcion:'Guante de prueba',categoria:'Guantes',moneda:'USD',costo:10,margen:35},'CAL-001':{codigo:'CAL-001',descripcion:'Botín de prueba',categoria:'Calzado',moneda:'ARS',costo:1000,margen:35}},fuentes:{},actualizaciones:{},config:{general:{dolar:1500,iva:21,margenEsp:25}},publico:{}}};
const q=new URLSearchParams(location.search);(q.get('corte')||'').split(',').filter(Boolean).forEach(t=>B.corte[t]=true);
const falla={data:null,error:{message:'TypeError: Failed to fetch'}},mal=t=>B.corte[t]||B.corte.todo;
const f0=window.fetch;window.fetch=(u,o)=>/api\\//.test(u)?(B.post.push([String(u),o&&o.body]),Promise.resolve(new Response(JSON.stringify({fotos:{}})))):f0(u,o);
const ses={access_token:'x',user:{email:'prueba@ejemplo.test'}};
window.supabase={createClient:()=>({
 from:t=>({select:()=>({order:()=>({range:async(a,b)=>{B.lecturas++;await new Promise(r=>setTimeout(r,40));return mal(t)?falla:{data:Object.entries(B.db[t]).sort().slice(a,b+1).map(([id,data])=>({id,data:structuredClone(data)}))}}})}),
  upsert:async r=>{await new Promise(r=>setTimeout(r,150));if(mal('guardar'))return falla;B.db[t][r.id]=structuredClone(r.data);return {}},delete:()=>({eq:async(_,id)=>{if(mal('guardar'))return falla;delete B.db[t][id];return {}}})}),
 rpc:async(n,p)=>n==='autorizado'?(mal('usuario')?falla:{data:true}):mal('guardar')?falla:(Object.assign(B.db[p.t][p.doc_id],p.patch),{}),
 channel:()=>{const c={on(_,__,fn){c.fn=fn;return c},subscribe(fn){c.est=fn;setTimeout(()=>fn('SUBSCRIBED'),5);return c}};B.canales.push(c);return c},
 auth:{getSession:async()=>({data:{session:ses}}),onAuthStateChange(){},signOut:async()=>({})}})}})()`;
const srv = http.createServer((q, r) => { const p = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
  if (p === 'falso.js') return r.end(FALSO);
  if (!/^(index\.html|acentos\.js|flex\.js|config\.js|icons\/[\w.-]+)$/.test(p)) { r.statusCode = 404; return r.end(); }
  let b = fs.readFileSync(path.join(RAIZ, p)); r.setHeader('content-type', p.endsWith('html') ? 'text/html' : p.endsWith('js') ? 'text/javascript' : 'image/png');
  if (p === 'index.html') b = String(b).replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase[^>]*>/, '<script src="falso.js">'); r.end(b); }).listen(0);
await new Promise((r) => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/`;
const nav = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((n) => fs.existsSync(n)), P = 9481;
const proc = spawn(nav, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${P}`, `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'casi-lista-'))}`, 'about:blank'], { stdio: 'ignore' });
let d; for (let i = 0; i < 60 && !d; i++) { await esperar(200); d = await fetch(`http://127.0.0.1:${P}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page'), () => null); }
const ws = new WebSocket(d.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map(), errores = []; ws.addEventListener('message', (m) => { m = JSON.parse(m.data); if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); pend.get(m.id)?.(m.result ?? {}); });
const cdp = (method, params = {}) => new Promise((ok) => { pend.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
const js = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(e + ' → ' + r.exceptionDetails.exception?.description); return r.result.value; };
const abrir = async (q = '', ms = 700) => { await cdp('Page.navigate', { url: base + q }); await esperar(ms); };
const foto = async (n) => { if (CAP) fs.writeFileSync(path.join(CAP, n + '.png'), Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64')); };
let mal = 0; const ver = (n, ok, x = '') => { if (!ok) mal++; console.log(ok ? 'ok ' : 'MAL', n, ok ? '' : x); };
const T = "document.querySelector('#tbLista').innerText", E = "document.querySelector('#status').textContent", A = "document.querySelector('#toast').textContent";
const dolar = (n) => js(`(()=>{const i=document.querySelector('#dolar');i.value='${n}';i.dispatchEvent(new Event('change'))})()`);
try {
  await abrir(); ver('carga y calcula con el dólar real', /20\.250/.test(await js(T)) && /Guardado en la nube/.test(await js(E)), await js(T) + await js(E));
  ver('el lector de Excel no se baja al entrar', !(await js('!!window.XLSX')));
  await dolar(1600); await esperar(400); ver('cambiar el dólar guarda y avisa', (await js('B.db.config.general.dolar')) === 1600 && /actualizado a/.test(await js(A)) && /21\.600/.test(await js(T)), await js(A));
  await js('B.corte.guardar=true'); await dolar(1900); await esperar(500);
  ver('si no se guardó el dólar, lo dice y vuelve al anterior', /No se guardó/.test(await js(A)) && /^1\.?600/.test(await js("document.querySelector('#dolar').value")) && /21\.600/.test(await js(T)), (await js(A)) + (await js("document.querySelector('#dolar').value"))); await foto('dolar-falla');
  await js('B.corte={}'); await js("B.db.config.general.dolar=1700;B.canales.forEach(c=>c.est('SUBSCRIBED'))"); await esperar(300); ver('al volver la conexión toma los cambios de otra compu', /22\.950/.test(await js(T)), await js(T));
  await js("B.corte={todo:true};dispatchEvent(new Event('online'))"); await esperar(300); ver('sin conexión: avisa y sigue mostrando la lista', /desactualizado/.test(await js(E)) && /22\.950/.test(await js(T)), await js(E)); await foto('sin-conexion');
  await js('B.corte={}'); await esperar(6500); ver('se recupera sola', /Guardado en la nube/.test(await js(E)), await js(E));
  await js("B.db.productos['GUA-001'].costo=20;(()=>{dispatchEvent(new Event('online'));B.canales[0].fn({eventType:'UPDATE',new:{id:'CAL-001',data:{...B.db.productos['CAL-001'],costo:2000}}})})()"); await esperar(250); ver('una lectura vieja no pisa un cambio recién llegado', /2\.700/.test(await js(T)), await js(T));
  await js("(()=>{const d=new DataTransfer();d.items.add(new File(['\\uFEFFCódigo,Descripción\\nGUA-009,Guante importado'],'l.csv'));const i=document.querySelector('#fileImport');i.files=d.files;i.dispatchEvent(new Event('change'))})()"); await esperar(4000); ver('importar un Excel baja el lector y funciona', await js("!!window.XLSX&&!document.querySelector('#modal').hidden"), await js(A)); await foto('importar');
  await abrir('?corte=config', 6200); ver('sin el dólar real no muestra ni manda precios', !/Guante/.test(await js(T)) && !(await js("B.post.some(p=>/precios/.test(p[0]))")) && /Reintentando/.test(await js(E)) && !(await js("document.querySelector('#dolar').value")), await js(T) + await js(E)); await foto('sin-dolar');
  await dolar(1234); await esperar(300); ver('ni deja pisar la configuración', (await js('B.db.config.general.dolar')) === 1500 && /no se guardó/i.test(await js(A)), await js(A));
  await js('B.corte={}'); await esperar(9500); ver('cuando vuelve, aparece todo bien', /20\.250/.test(await js(T)), await js(E));
  await esperar(5300); ver('y ahí sí manda los precios correctos', await js("B.post.some(p=>/lista.precios/.test(p[0])&&JSON.parse(p[1]).dolar===1500)"));
  await abrir('?corte=usuario'); const e1 = await js(E); await js('B.corte={}'); await esperar(8800); ver('si no pudo verificar el usuario, reintenta solo', /Reintentando/.test(e1) && /20\.250/.test(await js(T)), e1);
  ver('sin errores de programa', !errores.length, errores.join('\n'));
} catch (e) { mal++; console.log('MAL', e.message); }
ws.close(); spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F']); srv.close(); console.log(mal ? mal + ' MAL' : 'TODO OK'); process.exit(mal ? 1 : 0);
