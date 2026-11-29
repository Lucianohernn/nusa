// Herramientas rápidas: calculadora, porcentajes y conversiones. Sin eval (la CSP lo prohíbe) y sin internet.
// Quick.calc('12*3+5') → { value: 41, text: '41' }   Quick.calc('10 km a millas') → { value: 6.21…, unit: 'mi', … }
// Devuelve null si el texto no es una cuenta (entonces la interfaz ofrece traducirlo).
(function (root) {
  // Unidades: [factor a la unidad base, grupo]. Temperatura aparte.
  const U = {};
  const add = (group, base, list) => { for (const [names, f] of list) for (const n of names) U[n] = { f, group, base, id: names[0] }; };
  add('len', 'm', [[['mm', 'milimetro', 'milimetros', 'millimeter', 'millimeters'], 0.001], [['cm', 'centimetro', 'centimetros', 'centimeter', 'centimeters'], 0.01],
    [['m', 'metro', 'metros', 'meter', 'meters', 'metre', 'metres'], 1], [['km', 'kilometro', 'kilometros', 'kilometer', 'kilometers'], 1000],
    [['in', 'pulgada', 'pulgadas', 'inch', 'inches'], 0.0254], [['ft', 'pie', 'pies', 'foot', 'feet'], 0.3048], [['yd', 'yarda', 'yardas', 'yard', 'yards'], 0.9144],
    [['mi', 'milla', 'millas', 'mile', 'miles'], 1609.344]]);
  add('mass', 'kg', [[['mg', 'miligramo', 'miligramos'], 1e-6], [['g', 'gramo', 'gramos', 'gram', 'grams'], 0.001], [['kg', 'kilo', 'kilos', 'kilogramo', 'kilogramos', 'kilogram', 'kilograms'], 1],
    [['t', 'tonelada', 'toneladas', 'ton', 'tons'], 1000], [['lb', 'lbs', 'libra', 'libras', 'pound', 'pounds'], 0.45359237], [['oz', 'onza', 'onzas', 'ounce', 'ounces'], 0.028349523125]]);
  add('vol', 'l', [[['ml', 'mililitro', 'mililitros', 'milliliter', 'milliliters'], 0.001], [['l', 'litro', 'litros', 'liter', 'liters', 'litre', 'litres'], 1],
    [['gal', 'galon', 'galones', 'gallon', 'gallons'], 3.785411784], [['taza', 'tazas', 'cup', 'cups'], 0.25]]);
  add('speed', 'kmh', [[['kmh', 'km/h'], 1], [['mph'], 1.609344], [['m/s', 'ms'], 3.6], [['nudo', 'nudos', 'knot', 'knots', 'kt'], 1.852]]);
  add('data', 'b', [[['b', 'byte', 'bytes'], 1], [['kb'], 1024], [['mb'], 1024 ** 2], [['gb'], 1024 ** 3], [['tb'], 1024 ** 4]]);
  add('time', 's', [[['s', 'seg', 'segundo', 'segundos', 'sec', 'second', 'seconds'], 1], [['min', 'minuto', 'minutos', 'minute', 'minutes'], 60],
    [['h', 'hora', 'horas', 'hour', 'hours'], 3600], [['dia', 'dias', 'day', 'days'], 86400], [['semana', 'semanas', 'week', 'weeks'], 604800]]);
  add('area', 'm2', [[['m2', 'm²'], 1], [['km2', 'km²'], 1e6], [['ha', 'hectarea', 'hectareas', 'hectare', 'hectares'], 1e4], [['acre', 'acres'], 4046.8564224]]);
  const TEMP = { c: 'c', celsius: 'c', 'ºc': 'c', '°c': 'c', f: 'f', fahrenheit: 'f', 'ºf': 'f', '°f': 'f', k: 'k', kelvin: 'k' };
  const toC = { c: (v) => v, f: (v) => (v - 32) * 5 / 9, k: (v) => v - 273.15 }, fromC = { c: (v) => v, f: (v) => v * 9 / 5 + 32, k: (v) => v + 273.15 };
  const LABEL = { b: 'B', kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB', kmh: 'km/h', m2: 'm²', km2: 'km²' };
  const TEMP_LABEL = { c: '°C', f: '°F', k: 'K' };

  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const num = (s) => Number(String(s).replace(',', '.'));

  /** "10 km a millas", "100 f en c", "5 gb to mb" */
  function convert(text) {
    const m = norm(text).match(/^(-?\d+(?:[.,]\d+)?)\s*([a-z°º²/]+(?:\/[a-z]+)?)\s+(?:a|en|to|in|=|->)\s+([a-z°º²/]+(?:\/[a-z]+)?)$/);
    if (!m) return null;
    const v = num(m[1]), a = m[2], b = m[3];
    if (TEMP[a] && TEMP[b]) { const r = fromC[TEMP[b]](toC[TEMP[a]](v)); return { value: r, unit: TEMP_LABEL[TEMP[b]], from: `${fmtNum(v)} ${TEMP_LABEL[TEMP[a]]}` }; }
    const ua = U[a], ub = U[b];
    if (!ua || !ub || ua.group !== ub.group) return null;
    return { value: v * ua.f / ub.f, unit: LABEL[ub.id] || ub.id, from: `${fmtNum(v)} ${LABEL[ua.id] || ua.id}` };
  }

  // ---- calculadora: tokens → descenso recursivo ----
  const FUN = { sqrt: Math.sqrt, raiz: Math.sqrt, abs: Math.abs, round: Math.round, redondear: Math.round, ln: Math.log, log: Math.log10,
    sin: (d) => Math.sin(d * Math.PI / 180), sen: (d) => Math.sin(d * Math.PI / 180), cos: (d) => Math.cos(d * Math.PI / 180), tan: (d) => Math.tan(d * Math.PI / 180) };
  const CONST = { pi: Math.PI, π: Math.PI, e: Math.E };

  function tokenize(src) {
    const s = norm(src).replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/\s+de\s+|\s+of\s+/g, ' * ');
    const out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === ' ') { i++; continue; }
      const n = s.slice(i).match(/^\d+(?:[.,]\d+)?/);
      if (n) { out.push({ t: 'n', v: num(n[0]) }); i += n[0].length; continue; }
      const w = s.slice(i).match(/^[a-zπ]+/);
      if (w) {
        if (w[0] in FUN) out.push({ t: 'f', v: FUN[w[0]] }); else if (w[0] in CONST) out.push({ t: 'n', v: CONST[w[0]] }); else return null;
        i += w[0].length; continue;
      }
      if ('+-*/^%()'.includes(c)) { out.push({ t: c }); i++; continue; }
      return null;
    }
    return out;
  }

  function parse(tokens) {
    let p = 0;
    const peek = () => tokens[p]?.t, take = () => tokens[p++];
    // sum: term (('+'|'-') term)*  — "200 + 15%" suma el 15% de 200
    function sum() {
      let a = term().v;
      while (peek() === '+' || peek() === '-') {
        const op = take().t, b = term();
        const d = b.pct ? a * b.v : b.v;
        a = op === '+' ? a + d : a - d;
      }
      return { v: a };
    }
    function term() {
      let a = unary();
      while (peek() === '*' || peek() === '/') {
        const op = take().t, b = unary();
        a = { v: op === '*' ? a.v * b.v : a.v / b.v };
      }
      return a;
    }
    function unary() {
      if (peek() === '-') { take(); const x = unary(); return { v: -x.v, pct: x.pct }; }
      if (peek() === '+') { take(); return unary(); }
      return power();
    }
    function power() {
      const base = postfix();
      if (peek() === '^') { take(); const ex = unary(); return { v: Math.pow(base.v, ex.v) }; }
      return base;
    }
    function postfix() {
      const x = primary();
      if (peek() === '%') { take(); return { v: x.v / 100, pct: true }; }
      return x;
    }
    function primary() {
      const t = take();
      if (!t) throw 0;
      if (t.t === 'n') return { v: t.v };
      if (t.t === 'f') { const x = primary(); return { v: t.v(x.v) }; }
      if (t.t === '(') { const x = sum(); if (take()?.t !== ')') throw 0; return x; }
      throw 0;
    }
    const r = sum();
    if (p !== tokens.length) throw 0;
    return r.v;
  }

  function fmtNum(v, locale = 'es', digits = 8) {
    if (!Number.isFinite(v)) return String(v);
    const a = Math.abs(v);
    if (a !== 0 && (a >= 1e15 || a < 1e-6)) return v.toExponential(6).replace(/\.?0+e/, 'e');
    return new Intl.NumberFormat(locale, { maximumFractionDigits: a >= 1000 ? 2 : digits, useGrouping: true }).format(v);
  }

  /** Cuenta o conversión. null = no es una cuenta (un número solo tampoco cuenta). */
  function calc(text, locale = 'es') {
    const src = String(text).trim();
    if (!src || src.length > 200) return null;
    const conv = convert(src);
    if (conv) return { value: conv.value, text: `${fmtNum(conv.value, locale, 4)} ${conv.unit}`, from: conv.from, kind: 'convert' };
    const tk = tokenize(src);
    if (!tk || !tk.length) return null;
    if (!tk.some((t) => t.t === 'f' || '+-*/^%'.includes(t.t))) return null;
    if (tk.length === 2 && tk[0].t === '-' && tk[1].t === 'n') return null; // "-5" solo
    let v;
    try { v = parse(tk); } catch { return null; }
    if (Number.isNaN(v)) return null;
    // Redondeo de errores binarios: 0.1+0.2 → 0.3
    if (Number.isFinite(v)) v = Number(v.toPrecision(12));
    return { value: v, text: Number.isFinite(v) ? fmtNum(v, locale) : '∞', kind: 'calc' };
  }

  root.Quick = { calc, fmtNum, units: U };
})(typeof window !== 'undefined' ? window : globalThis);
