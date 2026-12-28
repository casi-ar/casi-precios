# CASI · Lista de precios — contexto para Claude

## Quién y qué
- Empresa: CASI (Compañía Argentina de Seguridad Industrial), Argentina. Hablar en español rioplatense (voseo), claro y sin tecnicismos: el dueño no programa y quiere que Claude haga todo.
- Proyecto: web interna de lista de precios (~340 productos de seguridad industrial) con login, más una lista pública para clientes.
- Viene de una primera versión hecha como página dentro de Claude. Esta carpeta es la versión para publicar como web propia.

## Archivos
- `index.html` — la app completa (HTML + CSS + JS en un archivo, sin build). Usa supabase-js 2.45.4, SheetJS 0.18.5 (leer Excel), pdf.js 3.11.174 (leer PDF) y ExcelJS 4.4.0 (exportar Excel con diseño), todos por CDN.
- (La lista pública `publica.html` se eliminó el 2026-12-02: para compartir se usa el PDF protegido.)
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

## Publicación (hecha el 2026-11-30)
- Web: https://precios.casi.ar (GitHub Pages, rama `main`, raíz; dominio propio desde 2026-12-04 vía CNAME en Cloudflare, DNS only. La dirección casi-ar.github.io/casi-precios redirige sola).
- GitHub: cuenta `casi-ar`, repo público `casi-ar/casi-precios`. Esta carpeta tiene git configurado SOLO para esa cuenta (user/email locales y remote `https://casi-ar@github.com/...`). No usar la cuenta del gym.
- Supabase: proyecto `alnudztgyaotiayuylod` (São Paulo, Free), org CASI. Se corrió `supabase/instalar-todo.sql` (schema + seed + usuario) y `supabase/permisos.sql` (GRANTs: los proyectos nuevos no los dan solos).
- `data/`, `supabase/seed.sql` e `instalar-todo.sql` NO se suben (costos y Excel del cliente): están en `.gitignore`.
- Usuario habilitado: casi.ar.ig@gmail.com. Para sumar a alguien: insertar su email en `public.usuarios` + Authentication → Users → invitar.
- Para publicar cambios: commit y `git push` en esta carpeta; Pages se actualiza solo en 1-2 minutos.

## Vínculo con la web de CASI
- La web (Cloudflare, repo local `Downloads/casi-web`) lee de esta lista SKU, descripción, categoría y sin stock (función `lista_para_web`, ver `supabase/acceso-web.sql`, gitignored porque tiene la clave). Manda la lista: nombre y código se editan acá.
- `acentos.js`: corrige tildes y errores de tipeo al guardar/importar productos.
- `pruebas/lista.mjs`: prueba la lista con una base de mentira (cortes, guardados que fallan, precios con dólar real). Correrla antes de publicar.
- Columna Foto: sale de `webUrl` (config.js) + `/api/fotos-lista`.

## Avisos
- No subir a GitHub nada con contraseñas. La anon key de Supabase sí puede ir en `config.js` (es pública por diseño; la seguridad la dan el login y RLS). La service_role key NUNCA va en el código.
- Plan Free de Supabase: el proyecto se pausa tras 7 días sin uso; se reactiva desde el panel.
- Productos sin costo en la lista original: 80 (se muestran "—" / "Consultar").
