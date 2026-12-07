/*
 * Buscador flexible: entiende errores de tipeo y de ortografía.
 * Si una palabra buscada no aparece tal cual, se reemplaza por las palabras más parecidas que sí existen
 * ("gunte" → guante, "votin" → botín, "zapatos" → zapato, "antiparras" → antiparra).
 * El mismo código está en casi-web/src/flex.js (la web). Si se cambia uno, cambiar el otro.
 */
(function (raiz) {
  // minúsculas, sin tildes, ñ → n
  const norm = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // cómo "suena" en castellano: b/v, s/z/c, ll/y, h muda, qu/k/c, g/j, letras dobles
  const sonido = (w) => w.replace(/ch/g, '#').replace(/h/g, '').replace(/qu/g, 'k').replace(/c([ei])/g, 's$1').replace(/c/g, 'k')
    .replace(/z/g, 's').replace(/v/g, 'b').replace(/w/g, 'u').replace(/ll/g, 'y').replace(/g([ei])/g, 'j$1').replace(/x/g, 'ks')
    .replace(/(.)\1+/g, '$1');
  // cantidad de letras a cambiar, sacar, agregar o dar vuelta para pasar de a a b (corta si pasa de max)
  function distancia(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let ant2 = null, ant = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const fila = [i]; let menor = i;
      for (let j = 1; j <= b.length; j++) {
        let d = Math.min(ant[j] + 1, fila[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (ant2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, ant2[j - 2] + 1);
        fila.push(d); if (d < menor) menor = d;
      }
      if (menor > max) return max + 1;
      ant2 = ant; ant = fila;
    }
    return ant[b.length];
  }
  const tolerancia = (n) => (n <= 3 ? 0 : n <= 5 ? 1 : n <= 8 ? 2 : 3);
  // Otras formas de decir lo mismo (lo que se busca → cómo figura en la lista)
  const SINONIMOS = { lentes: ['anteojo'], gafas: ['anteojo'], barbijo: ['barbijo', 'mascarilla'], tapaboca: ['barbijo'], tapabocas: ['barbijo'],
    zapatilla: ['zapato'], zapatillas: ['zapato'], borcego: ['botin'], borcegos: ['botin'], borceguies: ['botin'], campera: ['campera', 'parka'],
    piloto: ['piloto', 'lluvia'], impermeable: ['lluvia'], arnes: ['arnes'], tapones: ['tapon'], orejeras: ['auditiv', 'copa'],
    matafuego: ['extintor', 'incendio'], faja: ['lumbar'], overol: ['mameluco'], enterito: ['mameluco'], careta: ['facial', 'mascara'], oido: ['auditiv'], oidos: ['auditiv'], ojos: ['ocular', 'anteojo'] };

  const RELLENO = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'para', 'en', 'por', 'un', 'una', 'al', 'a']);

  /** Arma el índice con todos los textos donde se busca. */
  function indice(textos) {
    const todo = textos.map(norm).join(' \n ');
    const palabras = new Map(); // palabra → su sonido
    for (const w of todo.split(/[^a-z0-9]+/)) if (w.length >= 3 && !/^\d+$/.test(w) && !palabras.has(w)) palabras.set(w, sonido(w));
    return { todo, palabras };
  }

  /** Para una palabra buscada devuelve las formas a buscar: ella misma si existe, o las más parecidas que existen.
   *  Siempre suma el singular ("zapatos" también encuentra "zapato"). */
  function alternativas(termino, idx) {
    const formas = formasDe(termino, idx);
    for (const f of [...formas]) {
      const sing = f.endsWith('es') && idx.palabras.has(f.slice(0, -2)) ? f.slice(0, -2) : f.endsWith('s') && f.length >= 5 ? f.slice(0, -1) : null;
      if (sing && !formas.includes(sing)) formas.push(sing);
    }
    return formas;
  }
  function formasDe(termino, idx) {
    const t = norm(termino).trim();
    if (!t) return [];
    // otras formas de decir lo mismo: se busca lo escrito (si existe) y también los sinónimos
    const sin = (SINONIMOS[t] || SINONIMOS[t.replace(/e?s$/, '')] || []).filter((x) => idx.todo.includes(x));
    if (sin.length) return [...new Set([...(idx.todo.includes(t) ? [t] : []), ...sin])];
    if (idx.todo.includes(t) || /\d/.test(t) || t.length <= 2) return [t];
    // plurales: "guantes" → "guante", "botines" → "botin", "luces" → "luz"
    for (const base of [t.replace(/ces$/, 'z'), t.replace(/es$/, ''), t.replace(/s$/, '')]) if (base !== t && idx.palabras.has(base)) return [base];
    // se compara lo escrito y también su singular ("votines" → "votin" → botín)
    const variantes = [...new Set([t, t.replace(/es$/, ''), t.replace(/s$/, '')])].filter((v) => v.length >= 3);
    const max = tolerancia(t.length);
    let mejor = max + 1, lista = [];
    for (const v of variantes) {
      const sv = sonido(v), extra = v === t ? 0 : 0.25;
      for (const [w, sw] of idx.palabras) {
        // la palabra entera, o su comienzo (si todavía se está escribiendo)
        const d = extra + Math.min(
          distancia(sv, sw, max), distancia(v, w, max),
          w.length > v.length ? distancia(sv, sonido(w.slice(0, v.length)), max) + 0.5 : 99,
        );
        if (d < mejor) { mejor = d; lista = [w]; } else if (d === mejor && d <= max && !lista.includes(w)) lista.push(w);
      }
    }
    return mejor <= max ? lista.slice(0, 6) : [t];
  }

  /** Interpreta lo escrito: para cada palabra, qué formas buscar. Dice si se corrigió algo y cómo. */
  function interpretar(q, idx) {
    // palabras de relleno ("guantes DE cuero") no se buscan, salvo que sea lo único escrito
    const todas = norm(q).split(/\s+/).filter(Boolean);
    const utiles = todas.filter((t) => !RELLENO.has(t));
    const terminos = (utiles.length ? utiles : todas).slice(0, 6);
    const grupos = terminos.map((t) => alternativas(t, idx));
    const corregido = grupos.some((g, i) => g[0] !== terminos[i] || (SINONIMOS[terminos[i]] && g.length > 1));
    return { grupos, corregido, texto: grupos.map((g) => g[0]).join(' ') };
  }

  /** ¿El texto cumple con lo buscado? (todas las palabras, cada una con alguna de sus formas) */
  const coincide = (texto, grupos) => { const n = norm(texto); return grupos.every((g) => g.some((a) => n.includes(a))); };

  const Flex = { norm, sonido, distancia, indice, alternativas, interpretar, coincide };
  if (typeof module === 'object' && module.exports) module.exports = Flex; else raiz.Flex = Flex;
})(typeof window !== 'undefined' ? window : globalThis);
