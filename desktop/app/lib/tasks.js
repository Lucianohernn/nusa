// Baca waktu dari kalimat tugas (Indonesia, Inggris & Spanyol). Sama dengan Sources/Tasks.swift versi Mac,
// minus NSDataDetector: bagian Inggris pakai aturan sendiri.
(function (root) {
  function tidy(s) {
    let t = s.replace(/\s{2,}/g, ' ').replace(/^[\s,.-]+|[\s,.-]+$/g, '');
    for (const tail of [' at', ' on', ' by', ' in', ' pada', ' pas', ' sekitar', ' untuk', ' buat', ' dalam', ' di', ' para', ' del', ' el']) {
      if (t.toLowerCase().endsWith(tail)) t = t.slice(0, -tail.length);
    }
    return t.trim();
  }

  function atTime(base, dayOffset, h, m) {
    const d = new Date(base);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(h, m, 0, 0);
    return d;
  }

  // Español: "a las 9", "a las nueve y media", "mañana por la tarde", "en 30 minutos", "el viernes"
  const ES_NUM = { una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
  const ES_DAYS = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
  const ES_NUMS = Object.keys(ES_NUM).join('|');
  const ES_HOUR = new RegExp(`\\b(?:a|sobre)\\s+las?\\s+(\\d{1,2}|${ES_NUMS})(?:[:.h](\\d{2})|\\s+y\\s+(media|cuarto)|\\s+menos\\s+(cuarto))?(?:\\s*(?:hs?|hrs?|horas?)\\b|\\s*(am|pm)\\b)?`, 'i');
  const plain = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function parse(raw, now = new Date()) {
    let rest = raw.trim();
    const cut = (re) => { const m = rest.match(re); if (!m) return null; rest = rest.replace(m[0], ' '); return m; };

    // Relatif: "30 menit lagi", "dalam 2 jam", "in 45 min"
    let m = cut(/\b(?:dalam\s+)?(\d{1,3})\s*(menit|mnt|jam)\s+lagi\b/i) || cut(/\bdalam\s+(\d{1,3})\s*(menit|mnt|jam)\b/i);
    if (m) return { title: tidy(rest) || raw, due: new Date(+now + (/^j/i.test(m[2]) ? 3600000 : 60000) * +m[1]) };
    m = cut(/\bin\s+(\d{1,3})\s*(m|min|mins|minutes?|h|hr|hrs|hours?)\b/i);
    if (m) return { title: tidy(rest) || raw, due: new Date(+now + (/^h/i.test(m[2]) ? 3600000 : 60000) * +m[1]) };
    // Español: "en 30 minutos", "dentro de 2 horas", "en una hora", "en media hora"
    m = cut(/\b(?:en|dentro\s+de)\s+(\d{1,3})\s*(minutos?|mins?|m|horas?|hrs?|hs|h)\b/i);
    if (m) return { title: tidy(rest) || raw, due: new Date(+now + (/^h/i.test(m[2]) ? 3600000 : 60000) * +m[1]) };
    m = cut(/\b(?:en|dentro\s+de)\s+(una\s+hora|media\s+hora)\b/i);
    if (m) return { title: tidy(rest) || raw, due: new Date(+now + (/^m/i.test(m[1]) ? 1800000 : 3600000)) };

    let day = null, hour = null, minute = 0, part = null, matched = false;

    // Español. Primero la hora y la parte del día, porque "mañana" puede ser "tomorrow" o "morning"
    if ((m = cut(ES_HOUR))) {
      const w = m[1].toLowerCase();
      hour = ES_NUM[w] ?? +w;
      minute = m[2] ? +m[2] : m[3] === 'media' ? 30 : m[3] === 'cuarto' ? 15 : 0;
      if (m[4]) { hour -= 1; minute = 45; }
      if (m[5]) hour = hour % 12 + (m[5].toLowerCase() === 'pm' ? 12 : 0);
      matched = true;
    }
    const esPart = { manana: 'pagi', tarde: 'sore', noche: 'malam' };
    if (hour == null && (m = cut(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:h|hs|hrs)?\s+(?:de|por|en)\s+la\s+(ma[ñn]ana|tarde|noche)\b/i))) {
      hour = +m[1]; minute = +(m[2] || 0); part = esPart[plain(m[3])]; matched = true;
    } else if ((m = cut(/\b(?:(?:de|por|en)\s+la|esta)\s+(ma[ñn]ana|tarde|noche)\b/i))) {
      part = esPart[plain(m[1])]; matched = true;
      if (/^esta\b/i.test(m[0].trim())) day = day ?? 0;
    } else if (cut(/\bal\s+mediod[ií]a\b/i)) { part = 'siang'; matched = true; }

    if (cut(/\bpasado\s+ma[ñn]ana\b/i)) { day = 2; matched = true; }
    else if (cut(/\bma[ñn]ana\b/i)) { day = 1; matched = true; }
    else if (cut(/\bhoy\b/i)) { day = 0; matched = true; }
    else if ((m = cut(/\b(?:(?:el|este)\s+)?(?:pr[oó]ximo\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i))) {
      day = (ES_DAYS[plain(m[1])] - now.getDay() + 7) % 7 || 7; matched = true;
    }

    if (day != null || hour != null || part) { /* ya se leyó en español */ }
    else if (cut(/\blusa\b/i)) { day = 2; matched = true; }
    else if (cut(/\b(besok|tomorrow)\b/i)) { day = 1; matched = true; }
    else if (cut(/\b(hari ini|today)\b/i)) { day = 0; matched = true; }
    if (hour != null) { /* hora ya leída en español */ }
    else if ((m = cut(/\b(?:jam|pukul)\s*(\d{1,2})(?:[.:](\d{2}))?\b/i))) { hour = +m[1]; minute = +(m[2] || 0); matched = true; }
    else if ((m = cut(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i))) {
      hour = +m[1] % 12 + (m[3].toLowerCase() === 'pm' ? 12 : 0); minute = +(m[2] || 0); matched = true;
    } else if ((m = cut(/\bat\s+(\d{1,2}):(\d{2})\b/i))) { hour = +m[1]; minute = +m[2]; matched = true; }
    if (part) { /* parte del día ya leída en español */ }
    else if ((m = cut(/\b(?:nanti\s+)?(pagi|siang|sore|malam)\b/i))) { part = m[1].toLowerCase(); matched = true; }
    else if (cut(/\btonight\b/i)) { part = 'malam'; matched = true; }
    if (!matched) return { title: raw.trim(), due: null };
    cut(/\bnanti\b/i);

    if (hour != null) {
      if (part === 'siang' && hour < 11) hour += 12;
      else if ((part === 'sore') && hour < 12) hour += 12;
      else if (part === 'malam') hour = hour === 12 ? 0 : hour < 12 ? hour + 12 : hour;
    } else if (part) hour = { pagi: 8, siang: 12, sore: 16, malam: 20 }[part];
    else hour = 9;
    if (hour > 23 || minute > 59) return { title: raw.trim(), due: null };
    let due = atTime(now, day ?? 0, hour, minute);
    if (day == null && due <= now) due = atTime(now, 1, hour, minute);
    return { title: tidy(rest) || raw.trim(), due };
  }

  root.TaskParser = { parse };
})(typeof window !== 'undefined' ? window : globalThis);
