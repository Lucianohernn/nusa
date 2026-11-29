// Notas: lógica pura (sin DOM) para poder probarla. La interfaz está en app.js.
// Una nota es { id, title, body, created, updated } (fechas en milisegundos).
(function (root) {
  const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  // Sin mayúsculas ni tildes, para que "accion" encuentre "Acción"
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const MAX_LABEL = 60;

  const Notes = {
    make(now = Date.now()) { return { id: uid(), title: '', body: '', created: now, updated: now }; },

    /** Más recientes primero. No modifica la lista original. */
    sort(list) { return [...list].sort((a, b) => b.updated - a.updated || b.created - a.created); },

    /** Lo que se guardó en disco puede venir roto o a medias: se queda solo con notas válidas. */
    clean(raw) {
      if (!Array.isArray(raw)) return [];
      const seen = new Set(), out = [];
      for (const n of raw) {
        if (!n || typeof n !== 'object' || typeof n.id !== 'string' || !n.id || seen.has(n.id)) continue;
        seen.add(n.id);
        const created = Number.isFinite(n.created) ? n.created : Date.now();
        out.push({ id: n.id, title: typeof n.title === 'string' ? n.title : '', body: typeof n.body === 'string' ? n.body : '', created, updated: Number.isFinite(n.updated) ? n.updated : created });
      }
      return out;
    },

    /** Título que se muestra en la lista: el título, o si falta, la primera línea del texto. Vacío si no hay nada. */
    label(n) {
      const t = n.title.trim();
      if (t) return t;
      const first = n.body.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || '';
      return first.length > MAX_LABEL ? first.slice(0, MAX_LABEL - 1) + '…' : first;
    },

    /** Vista previa de una línea: el texto sin la línea que ya se usó como título. */
    preview(n) {
      const lines = n.body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!n.title.trim()) lines.shift();
      const p = lines.join(' ');
      return p.length > 90 ? p.slice(0, 89) + '…' : p;
    },

    stats(text) {
      const t = String(text).trim();
      return { words: t ? t.split(/\s+/).length : 0, chars: String(text).length };
    },

    /** Filtra por título o texto; cada palabra de la búsqueda debe aparecer. */
    search(list, q) {
      const words = norm(q).split(/\s+/).filter(Boolean);
      if (!words.length) return list;
      return list.filter((n) => { const hay = norm(n.title + '\n' + n.body); return words.every((w) => hay.includes(w)); });
    },
  };

  root.Notes = Notes;
})(typeof window !== 'undefined' ? window : globalThis);
