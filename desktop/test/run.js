// node test/run.js — pruebas de ubicación, notas, lector de tareas y letras
require('../app/lib/place.js');
require('../app/lib/notes.js');
require('../app/lib/quick.js');
require('../app/lib/tasks.js');
const { Place, Notes, Quick, TaskParser } = globalThis;
let fail = 0;
const ok = (name, cond, extra = '') => { console.log(cond ? 'ok  ' : 'FAIL', name, extra); if (!cond) fail++; };

// Ubicación
ok('ciudad por defecto: Buenos Aires', Place.city('Buenos Aires').tz === 'America/Argentina/Buenos_Aires' && Place.CITIES[0].name === 'Buenos Aires');
ok('ciudad desconocida → Buenos Aires', Place.city('Atlantis').name === 'Buenos Aires');
ok('etiqueta de zona Argentina = GMT-3', Place.zoneLabel('America/Argentina/Buenos_Aires') === 'GMT-3');
ok('todas las ciudades tienen zona válida', Place.CITIES.every((c) => /^GMT[+-]\d/.test(c.zone) && Number.isFinite(c.lat) && Number.isFinite(c.lon)));
ok('nombres de ciudad únicos', new Set(Place.CITIES.map((c) => c.name)).size === Place.CITIES.length);
ok('lugar detectado conserva datos', (() => { const q = Place.place({ name: 'Rosario', lat: '-32.9', lon: '-60.6', tz: 'America/Argentina/Buenos_Aires' }); return q.lat === -32.9 && q.zone === 'GMT-3'; })());
ok('zona inválida → segura', Place.place({ name: 'X', lat: 1, lon: 2, tz: 'Not/AZone' }).tz === Place.CITIES[0].tz);

// Notas
const n1 = { ...Notes.make(1000), title: 'Acción reivindicatoria', body: 'Derecho real\nartículo 2247', updated: 3000 };
const n2 = { ...Notes.make(1000), title: '', body: '  \nContratos: capacidad\nobjeto y causa', updated: 2000 };
const n3 = { ...Notes.make(1000), title: 'Vacía', body: '', updated: 1000 };
ok('notas: más reciente primero', Notes.sort([n3, n1, n2]).map((n) => n.title || 'x').join() === 'Acción reivindicatoria,x,Vacía');
ok('notas: sort no muta', (() => { const a = [n3, n1]; Notes.sort(a); return a[0] === n3; })());
ok('notas: título propio', Notes.label(n1) === 'Acción reivindicatoria');
ok('notas: sin título usa primera línea con texto', Notes.label(n2) === 'Contratos: capacidad');
ok('notas: vacía → etiqueta vacía', Notes.label(Notes.make()) === '');
ok('notas: etiqueta larga se recorta', Notes.label({ ...n3, title: '', body: 'a'.repeat(200) }).length === 60);
ok('notas: vista previa omite la línea usada de título', Notes.preview(n2) === 'objeto y causa' && Notes.preview(n1) === 'Derecho real artículo 2247');
ok('notas: conteo', JSON.stringify(Notes.stats('uno dos\n tres')) === '{"words":3,"chars":13}' && Notes.stats('  ').words === 0);
ok('notas: búsqueda sin tildes ni mayúsculas', Notes.search([n1, n2, n3], 'ACCION').length === 1 && Notes.search([n1, n2, n3], 'capacidad causa')[0] === n2);
ok('notas: búsqueda vacía devuelve todo', Notes.search([n1, n2], '  ').length === 2);
ok('notas: limpia datos rotos', (() => { const c = Notes.clean([n1, n1, null, 5, { id: '' }, { id: 'z', title: 7, body: null, created: 'x' }]); return c.length === 2 && c[1].title === '' && c[1].body === '' && Number.isFinite(c[1].updated); })());
ok('notas: lo guardado no-arreglo → vacío', Notes.clean('basura').length === 0 && Notes.clean(undefined).length === 0);
ok('notas: ids distintos', Notes.make().id !== Notes.make().id);


// Rápido: calculadora y conversiones
const qv = (t) => Quick.calc(t, 'es')?.value, qt = (t) => Quick.calc(t, 'es')?.text;
ok('calc: precedencia y paréntesis', qv('12*3+5') === 41 && qv('(2+3)*4') === 20 && qv('2^10') === 1024 && qv('-2^2') === -4);
ok('calc: coma decimal y x como por', qv('3,5*2') === 7 && qv('12x3') === 36 && qv('10÷4') === 2.5);
ok('calc: sin errores binarios', qv('0.1+0.2') === 0.3);
ok('calc: porcentajes', qv('15% de 200') === 30 && qv('200 + 15%') === 230 && qv('200 - 10%') === 180 && qv('50%') === 0.5);
ok('calc: funciones en grados', qv('sqrt(81)') === 9 && qv('raiz 16') === 4 && qv('sin(30)') === 0.5);
ok('calc: formato argentino', qt('1000000*3') === '3.000.000' && qt('1/4') === '0,25');
ok('conversiones', qt('10 km a millas') === '6,2137 mi' && qt('37 c a f') === '98,6 °F' && qt('5 gb to mb') === '5.120 MB' && qt('2 horas en minutos') === '120 min');
ok('conversión entre grupos distintos → no', Quick.calc('10 kg a km') === null);
ok('texto normal no es cuenta', ['hola como estas', 'casa de juan', '42', '-5', '1+', ''].every((t) => Quick.calc(t) === null));
ok('división por cero no rompe', qt('10/0') === '∞');

// Pembaca tugas: "sekarang" = Minggu 8 Nov 2026 17:30 (jam lokal mesin tes)
const now = new Date(2026, 10, 8, 17, 30);
const fmt = (d) => d ? `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '-';
for (const [input, title, due] of [
  ['meeting besok jam 2 siang', 'meeting', 'Mon 9 14:00'], ['Rapat QC besok jam 9', 'Rapat QC', 'Mon 9 09:00'],
  ['minum obat 30 menit lagi', 'minum obat', 'Sun 8 18:00'], ['telpon ibu nanti malam', 'telpon ibu', 'Sun 8 20:00'],
  ['upload video jam 7 malam', 'upload video', 'Sun 8 19:00'], ['bayar listrik jam 9', 'bayar listrik', 'Mon 9 09:00'],
  ['beli galon lusa', 'beli galon', 'Tue 10 09:00'], ['cek mesin jam 15.30', 'cek mesin', 'Mon 9 15:30'],
  ['beresin laporan', 'beresin laporan', '-'], ['Call Budi tomorrow at 9am', 'Call Budi', 'Mon 9 09:00'],
  ['Submit report in 2 hours', 'Submit report', 'Sun 8 19:30'], ['Rekap journal untuk 1 jam lagi', 'Rekap journal', 'Sun 8 18:30'],
  ['cek email dalam 30 menit', 'cek email', 'Sun 8 18:00'], ['Gym tonight', 'Gym', 'Sun 8 20:00'],
  // Español
  ['reunión mañana a las 9', 'reunión', 'Mon 9 09:00'], ['llamar a Juan en 30 minutos', 'llamar a Juan', 'Sun 8 18:00'],
  ['pagar la luz hoy a las 20', 'pagar la luz', 'Sun 8 20:00'], ['cena esta noche', 'cena', 'Sun 8 20:00'],
  ['dentista el viernes a las 10 de la mañana', 'dentista', 'Fri 13 10:00'], ['comprar pan mañana por la tarde', 'comprar pan', 'Mon 9 16:00'],
  ['estudiar a las 9 y media de la noche', 'estudiar', 'Sun 8 21:30'], ['médico pasado mañana a las 15:30', 'médico', 'Tue 10 15:30'],
  ['tomar pastilla en una hora', 'tomar pastilla', 'Sun 8 18:30'], ['entregar informe dentro de 2 horas', 'entregar informe', 'Sun 8 19:30'],
  ['regar las plantas', 'regar las plantas', '-'], ['clase de inglés el lunes a las dos de la tarde', 'clase de inglés', 'Mon 9 14:00'],
  ['reunión a las 10 menos cuarto', 'reunión', 'Mon 9 09:45'], ['pasear al perro al mediodía', 'pasear al perro', 'Mon 9 12:00'],
  ['cumpleaños de Ana el domingo', 'cumpleaños de Ana', 'Sun 15 09:00'], ['mañana por la mañana gimnasio', 'gimnasio', 'Mon 9 08:00'],
  ['llamar a mamá a las 8pm', 'llamar a mamá', 'Sun 8 20:00'], ['cita 9 de la noche', 'cita', 'Sun 8 21:00'],
]) {
  const r = TaskParser.parse(input, now);
  ok(`"${input}"`, r.title === title && fmt(r.due) === due, `-> "${r.title}" @ ${fmt(r.due)}`);
}

// Idiomas: cada L('...') literal de app.js debe tener su traducción al español, con los mismos {marcadores}
require('../app/lib/i18n.js');
{
  const src = require('fs').readFileSync(require('path').join(__dirname, '../app/app.js'), 'utf8');
  const keys = new Set([...src.matchAll(/\bL\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'")));
  const missing = [...keys].filter((k) => !(k in I18n.ES));
  ok(`español: ${keys.size} textos de app.js traducidos`, missing.length === 0, missing.length ? '-> faltan: ' + missing.join(' | ') : '');
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  const bad = Object.entries(I18n.ES).filter(([k, v]) => holes(k.replace(/\|.*$/, '')) !== holes(v));
  ok('español: mismos {marcadores} que el inglés', bad.length === 0, bad.map(([k]) => k).join(' | '));
  ok('idioma: sin traducción → inglés; contexto "|" no se muestra', I18n.t('Clear|tray') === 'Clear' && I18n.t('Nothing here') === 'Nothing here' && I18n.t('{n} to do', { n: 3 }) === '3 to do');
  I18n.set('es');
  ok('idioma: español con variables', I18n.t('{n} to do', { n: 3 }) === '3 por hacer' && I18n.t('Clear|tray') === 'Vaciar' && I18n.compass('WNW') === 'ONO');
  I18n.set('en');
}

// Lirik (tanpa internet: server-nya dipalsuin)
const Lyrics = require('../lyrics.js');
const { splitArtist, ownClock } = require('../media.js');
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
ok('LRC: waktu ganda, waktu per kata, offset', eq(Lyrics.parseLRC('[ar:X]\n[offset:+500]\n[00:10.50][01:00.5]<00:10.50>Halo <00:11.00>dunia\n[00:20.00]\nbukan lirik'),
  [{ t: 10, text: 'Halo dunia' }, { t: 19.5, text: '' }, { t: 60, text: 'Halo dunia' }]));
ok('judul: embel-embel dibuang, versi dibiarin', eq(['Yellow (Official Video)', 'Bohemian Rhapsody - Remastered 2011', 'Komang (Live)', 'Peaches (feat. Daniel Caesar)', 'Stay With Me'].map(Lyrics.cleanTitle),
  ['Yellow', 'Bohemian Rhapsody', 'Komang (Live)', 'Peaches', 'Stay With Me']));
ok('judul YouTube "Artis - Judul"', Lyrics.readings({ title: 'NOAH - Separuh Aku (Official Music Video)', artist: 'Musica Studios' }).some((r) => r.artist === 'NOAH' && r.title === 'Separuh Aku'));
ok('Apple Music: artis & album dipisah', eq(splitArtist({ app: 'Apple Music', artist: 'Tulus — Manusia', album: '' }), { app: 'Apple Music', artist: 'Tulus', album: 'Manusia' })
  && splitArtist({ app: 'Spotify', artist: 'A — B', album: '' }).artist === 'A — B');

const rec = (trackName, artistName, duration, o = {}) => ({ trackName, artistName, duration, syncedLyrics: '[00:01.00]la la', plainLyrics: 'la la', ...o });
const pickOne = (list, m) => Lyrics.pick(list, Lyrics.readings(m), m.duration);
ok('artis lain ditolak', pickOne([rec('Home', 'Edward Sharpe', 200)], { title: 'Home', artist: 'Michael Bublé', duration: 200 }) === null);
ok('aksen & VEVO tetap cocok', !!pickOne([rec('Déjà Vu', 'Beyoncé', 240)], { title: 'Deja Vu', artist: 'BeyonceVEVO', duration: 240 })?.synced);
ok('durasi beda jauh → nggak disinkronin', eq(((r) => [r.synced, r.plain])(pickOne([rec('Yellow', 'Coldplay', 267)], { title: 'Yellow', artist: 'Coldplay', duration: 300 })), [null, 'la la']));
ok('versi live nggak pakai waktu studio', pickOne([rec('Yellow', 'Coldplay', 267)], { title: 'Yellow (Live)', artist: 'Coldplay', duration: 267 })?.synced === null);
ok('tanpa artis: cuma yang persis', pickOne([rec('Intro', 'X', 120)], { title: 'Intro', artist: '', duration: 128 }) === null);

const ck = ownClock();
const first = ck({ source: 'a', title: '1', artist: '', playing: true }), second = ck({ source: 'a', title: '2', artist: '', playing: true });
ok('posisi sendiri: cuma kalau liat lagunya mulai', first.noClock === true && second.noClock === false && second.position === 0);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const calls = [], seen = [];
  const fetchFn = async (url) => { calls.push(url); return { status: 200, ok: true, json: async () => rec(new URL(url).searchParams.get('track_name'), 'A', 100) }; };
  const ly = Lyrics.create((l) => seen.push(l && l.state + ':' + l.key.split('\n')[0]), { fetchFn, delay: 20, retry: 20 });
  ly.track({ title: 'Satu', artist: 'A', duration: 100 });
  await wait(50);
  ok('lirik mati: nggak nyentuh internet', calls.length === 0 && seen.length === 0);
  ly.enable(true);
  for (const t of ['Dua', 'Tiga', 'Empat']) ly.track({ title: t, artist: 'A', duration: 100 }); // Next dipencet cepat
  await wait(80);
  ok('Next berkali-kali: cuma lagu terakhir yang dicari', calls.length === 1 && seen.at(-1) === 'ok:Empat');
  for (let i = 0; i < 5; i++) ly.track({ title: 'Empat', artist: 'A', duration: 100.4 });
  await wait(50);
  ok('lagu sama: nggak dicari lagi', calls.length === 1);
  ly.track(null);
  ok('berhenti: lirik dibersihin', seen.at(-1) === null);

  let broken = true;
  const flaky = Lyrics.create((l) => seen.push(l && l.state), { delay: 5, retry: 20, fetchFn: async (u) => { if (broken) { broken = false; throw new Error('offline'); } return fetchFn(u); } });
  flaky.enable(true);
  flaky.track({ title: 'Lima', artist: 'A', duration: 100 });
  await wait(90);
  ok('internet putus: dicoba lagi', eq(seen.slice(-3), ['loading', 'error', 'ok']));
  process.exit(fail ? 1 : 0);
})();
