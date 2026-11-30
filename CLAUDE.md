# CASI · Lista de precios — contexto para Claude

## Quién y qué
- Empresa: CASI (Compañía Argentina de Seguridad Industrial), Argentina. Hablar en español rioplatense (voseo), claro y sin tecnicismos: el dueño no programa y quiere que Claude haga todo.
- Proyecto: web interna de lista de precios (~340 productos de seguridad industrial) con login, más una lista pública para clientes.
- Viene de una primera versión hecha como página dentro de Claude. Esta carpeta es la versión para publicar como web propia.

## Archivos
- `index.html` — la app completa (HTML + CSS + JS en un archivo, sin build). Usa supabase-js 2.45.4, SheetJS 0.18.5 (leer Excel), pdf.js 3.11.174 (leer PDF) y ExcelJS 4.4.0 (exportar Excel con diseño), todos por CDN.
- `publica.html` — lista para clientes, sin login. Lee `publico` id `lista`.
- `config.js` — `supabaseUrl` y `supabaseAnonKey` (VACÍOS: completar con los del proyecto).
- `supabase/schema.sql` — tablas, RLS, funciones `autorizado()` y `merge_doc()`, realtime.
- `supabase/seed.sql` — carga los 339 productos y la configuración.
- `data/` — los mismos datos en JSON, el logo y el Excel original del cliente.

## Modelo de datos
Tablas `productos`, `fuentes`, `actualizaciones`, `config`, `publico`: todas `(id text pk, data jsonb, updated_at)`. El JS tiene un adaptador (`crearDB`) que las usa como colecciones de documentos.
- Producto (`data`): `codigo` (= SKU, también es el id), `descripcion`, `categoria`, `linea`, `unidad`, `moneda` ('USD'|'ARS'), `costo` (en esa moneda), `margen` (% regular, 35), `margenEsp` (% especial; si falta usa config.general.margenEsp = 25), `dolar` (dólar propio opcional), `precio` (precio fijo en pesos si no hay costo+margen), `orden` (orden de la lista original), `actualizado`, `sinStock` (bool), `sinStockDesde`.
- Cálculo: costo en pesos = costo × dólar (si USD). Precio regular = costo pesos × (1 + margen). Precio especial = costo pesos × (1 + margenEsp). Precios en US$ = precio / dólar. Dólar general en `config/general.dolar` (1630).
- SKU: prefijo de 3 letras por categoría + número (GUA-001, CAL-003, RES-041…). Nuevos productos toman el siguiente número de su categoría.
- `fuentes`: documentos de proveedores con reglas "código del documento = mi SKU". `actualizaciones`: revisiones de precios pendientes/aplicadas (flujo: cargar documento → revisar → aplicar).
- `usuarios` (tabla aparte): emails habilitados. Sólo esos ven datos (RLS con `autorizado()`).

## Pasos pendientes para publicar
1. Crear proyecto en Supabase (región São Paulo, plan Free). Correr `schema.sql` y después `seed.sql`.
2. En Supabase → Authentication → Sign In / Providers: desactivar "Allow new users to sign up".
3. En Authentication → URL Configuration: poner como Site URL la dirección final de la web (y agregarla a Redirect URLs), para que funcionen la invitación y "me olvidé la contraseña".
4. Completar `config.js` con la Project URL y la anon key (Settings → API).
5. Subir esta carpeta al repo `casi-precios` en GitHub y publicar: GitHub Pages si el repo es público, o Vercel (gratis) si es privado. Es un sitio estático: no hay build.
6. Dar acceso al dueño: insertar su email en `public.usuarios` e invitarlo desde Authentication → Users → "Invite user". Él elige su contraseña desde el mail.
7. Probar: login, lista con 339 productos, marcar sin stock, exportar Excel, lista pública.

## Avisos
- No subir a GitHub nada con contraseñas. La anon key de Supabase sí puede ir en `config.js` (es pública por diseño; la seguridad la dan el login y RLS). La service_role key NUNCA va en el código.
- Plan Free de Supabase: el proyecto se pausa tras 7 días sin uso; se reactiva desde el panel.
- Productos sin costo en la lista original: 80 (se muestran "—" / "Consultar").
