// Corrige tildes y errores de tipeo frecuentes en los nombres de productos de CASI.
// Lo usa la lista de precios al guardar o importar productos (y la web copia el nombre de la lista).
// Para sumar una palabra: agregala a PALABRAS (en mayúsculas, sin tilde → con tilde).
(function (global) {
  const PALABRAS = {
    // Tildes
    ACIDOS: 'ÁCIDOS', ACIDO: 'ÁCIDO', ACRILICO: 'ACRÍLICO', ACRILICA: 'ACRÍLICA', ALGODON: 'ALGODÓN', ANTICAIDA: 'ANTICAÍDA',
    ANTIESTATICO: 'ANTIESTÁTICO', ANTIESTATICA: 'ANTIESTÁTICA', ARNES: 'ARNÉS', BASTON: 'BASTÓN', BATERIA: 'BATERÍA', BATERIAS: 'BATERÍAS',
    BORCEGUI: 'BORCEGUÍ', BORCEGUIS: 'BORCEGUÍS', BOTIN: 'BOTÍN', BOTIQUIN: 'BOTIQUÍN', CAMISOLIN: 'CAMISOLÍN', CAMION: 'CAMIÓN',
    DIELECTRICO: 'DIELÉCTRICO', DIELECTRICA: 'DIELÉCTRICA', DOMESTICO: 'DOMÉSTICO', ECONOMICA: 'ECONÓMICA', ECONOMICO: 'ECONÓMICO',
    ELASTICO: 'ELÁSTICO', ELASTICA: 'ELÁSTICA', ELECTRICO: 'ELÉCTRICO', ESTACION: 'ESTACIÓN', ESTATICO: 'ESTÁTICO', EXAMINACION: 'EXAMINACIÓN',
    EXTENSION: 'EXTENSIÓN', FERULAS: 'FÉRULAS', FRANCES: 'FRANCÉS', GEOLOGO: 'GEÓLOGO', HIGIENICA: 'HIGIÉNICA', IGNIFUGA: 'IGNÍFUGA',
    IGNIFUGO: 'IGNÍFUGO', LAMPARA: 'LÁMPARA', LATEX: 'LÁTEX', LINEA: 'LÍNEA', MAS: 'MÁS', MASCARA: 'MÁSCARA', METALICA: 'METÁLICA',
    METALICO: 'METÁLICO', MOVIL: 'MÓVIL', ORGANICOS: 'ORGÁNICOS', PANTALON: 'PANTALÓN', PARABOLICO: 'PARABÓLICO', PARABOLICOS: 'PARABÓLICOS',
    PARTICULAS: 'PARTÍCULAS', PLASTICA: 'PLÁSTICA', PLASTICO: 'PLÁSTICO', POLIESTER: 'POLIÉSTER', PRECAUCION: 'PRECAUCIÓN',
    PROTECCION: 'PROTECCIÓN', RIGIDA: 'RÍGIDA', RIGIDO: 'RÍGIDO', SEGUN: 'SEGÚN', SEMIMASCARA: 'SEMIMÁSCARA', SENALIZACION: 'SEÑALIZACIÓN',
    SINTETICO: 'SINTÉTICO', SINTETICA: 'SINTÉTICA', SUJECION: 'SUJECIÓN', TECNICA: 'TÉCNICA', TERMICO: 'TÉRMICO', TERMICA: 'TÉRMICA',
    TRIANGULO: 'TRIÁNGULO', UNICO: 'ÚNICO', VALVULA: 'VÁLVULA',
    // Errores de tipeo
    ABSORVENTE: 'ABSORBENTE', ARCES: 'ARNÉS', DELANTA: 'DELANTAL', DORZAL: 'DORSAL', HIGENICA: 'HIGIÉNICA', INSEROS: 'INSERTOS',
    INTENCIDAD: 'INTENSIDAD', INTERLIHGT: 'INTERLIGHT', METGROS: 'METROS', NARANJAVERDE: 'NARANJA/VERDE', OVEROLL: 'OVEROL',
    RELFECTIVO: 'REFLECTIVO', RELFECTIVOS: 'REFLECTIVOS', RELFECTIVA: 'REFLECTIVA',
  };
  const FRASES = [[/\bANTO\s+CORTE\b/gi, 'ANTICORTE']];
  const conCaso = (orig, nuevo) =>
    orig === orig.toUpperCase() ? nuevo
      : orig[0] === orig[0].toUpperCase() ? nuevo[0] + nuevo.slice(1).toLowerCase()
      : nuevo.toLowerCase();
  function acentuar(texto) {
    let s = String(texto ?? '');
    for (const [re, rep] of FRASES) s = s.replace(re, (m) => conCaso(m, rep));
    return s.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g, (w) => {
      const n = PALABRAS[w.toUpperCase()];
      return n ? conCaso(w, n) : w;
    });
  }
  global.acentuar = acentuar;
  if (typeof module !== 'undefined') module.exports = { acentuar, PALABRAS };
})(typeof window !== 'undefined' ? window : globalThis);
