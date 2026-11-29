// Nusa untuk Windows & Linux. Logikanya ngikutin versi Mac (Sources/*.swift).
'use strict';

const CANVAS_W = 840;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = {
  get: (k, d) => { try { const v = localStorage.getItem('nusa.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('nusa.' + k, JSON.stringify(v)); } catch {} },
};
const pad = (n) => String(n).padStart(2, '0');
const clock = (sec) => { const s = Math.max(0, Math.floor(sec)); return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const hhmm = (d, tz) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) }).format(d);
const isWin = window.nusa?.platform === 'win32';
// Idiomas (lib/i18n.js): L(clave en inglés, variables) devuelve el texto en el idioma elegido
const L = (k, v) => I18n.t(k, v);
const locale = () => I18n.locale();

/* ================= tema ================= */
// Tema bawaan doang — nggak ada impor/kustom dari file. Tiap tema cuma nimpa CSS variable.
let appliedVars = [];
const shade = (a) => `rgba(255,255,255,${a})`;
// Palet lengkap per tema: bg, text, mint (aksen utama), green, rest (hangat), late (peringatan).
// Permukaan (dim/faint/line/chip/chip2) diturunin dari putih, tapi bisa ditimpa per tema.
const T = (id, name, c) => ({ id, name, colors: { dim: shade(.62), faint: shade(.42), line: shade(.12), chip: shade(.09), chip2: shade(.16), ...c } });
const BUILTIN_THEMES = [
  { id: 'classic', name: 'Classic', colors: {} },
  // Palet gelap pilihan, diadaptasi dari skema terkenal biar warnanya enak & kebaca.
  T('midnight', 'Midnight', { bg: '#0a0f1c', text: '#eaeefb', mint: '#6ea8fe', green: '#4de2c0', rest: '#a5b4fc', late: '#fb7185' }),
  T('tokyo', 'Tokyo Night', { bg: '#1a1b26', text: '#c0caf5', mint: '#7aa2f7', green: '#9ece6a', rest: '#e0af68', late: '#f7768e' }),
  T('nord', 'Nord', { bg: '#2e3440', text: '#eceff4', mint: '#88c0d0', green: '#a3be8c', rest: '#ebcb8b', late: '#bf616a' }),
  T('dracula', 'Dracula', { bg: '#282a36', text: '#f8f8f2', mint: '#bd93f9', green: '#50fa7b', rest: '#ffb86c', late: '#ff5555' }),
  T('gruvbox', 'Gruvbox', { bg: '#1d2021', text: '#ebdbb2', mint: '#8ec07c', green: '#b8bb26', rest: '#fabd2f', late: '#fb4934' }),
  T('rose', 'Rosé Pine', { bg: '#191724', text: '#e0def4', mint: '#c4a7e7', green: '#9ccfd8', rest: '#f6c177', late: '#eb6f92' }),
  T('sunset', 'Sunset', { bg: '#1a0f14', text: '#ffe9d6', mint: '#ff9e64', green: '#9ece6a', rest: '#ffc777', late: '#ff5c8a' }),
  T('forest', 'Forest', { bg: '#0b120d', text: '#e6f2e8', mint: '#7dd48a', green: '#4ade80', rest: '#d9c46a', late: '#ff7a6b' }),
  T('ocean', 'Ocean', { bg: '#04141c', text: '#dff6f5', mint: '#38e0c4', green: '#5eead4', rest: '#7dd3fc', late: '#fb7185' }),
  T('mono', 'Mono', { bg: '#0a0a0b', text: '#f5f5f5', mint: '#e5e5e5', green: '#c4c4c4', rest: '#a3a3a3', late: '#ff6b6b' }),
];
const GLOWS = [['auto', 'Auto (album art)'], ['off', 'Off'], ['#8b5cf6', 'Violet'], ['#3b82f6', 'Blue'], ['#22d3a0', 'Green'], ['#ec4899', 'Pink'], ['#f97316', 'Orange']];
const glowColor = () => S.glow === 'off' ? null : S.glow === 'auto' ? (S.tint || '#8b5cf6') : S.glow;
const IDLE_MODES = [['lip', 'Thin line'], ['clock', 'Clock always visible'], ['hidden', 'Hidden']];
const themeById = (id) => BUILTIN_THEMES.find((t) => t.id === id) || BUILTIN_THEMES[0];

/** Suntik warna tema ke CSS variable di :root. Tema "classic" = nggak nimpa apa-apa (pakai default CSS). */
function applyTheme() {
  const t = themeById(S.theme), root = document.documentElement.style;
  for (const k of appliedVars) root.removeProperty(k);
  appliedVars = [];
  for (const [k, v] of Object.entries(t.colors || {})) { root.setProperty('--' + k, v); appliedVars.push('--' + k); }
}
// Lokasi: default ikut lokasi user (LS city = 'auto'); hasil deteksi terakhir disimpen biar pas nyala langsung kepake
const AUTO_PLACE = LS.get('city', 'auto') === 'auto';
const startPlace = () => {
  if (LS.get('city') === 'custom' && LS.get('customPlace', null)) return Place.place(LS.get('customPlace'));
  if (!AUTO_PLACE) return Place.city(LS.get('city'));
  const last = LS.get('autoPlace', null);
  return last ? Place.place(last) : Place.city('Buenos Aires');
};
const S = {
  hover: false, expanded: false, pinned: false, tab: ['home', 'music', 'tasks', 'notes', 'quick', 'tray', 'clips'].includes(LS.get('tab', 'home')) ? LS.get('tab', 'home') : 'home', flash: null,
  media: null, tint: null, weather: null, battery: null,
  timer: null, focus: null, clips: [], tasks: LS.get('tasks', []),
  place: startPlace(), autoPlace: AUTO_PLACE, locating: false, placeQ: '', placeRes: null,
  // Ajustes de la isla: idleMode = línea fina | reloj siempre visible | oculta; glow = auto (portada) | off | color; rainAlerts = aviso de lluvia
  // Rápido: calculadora/conversiones (local) y traducción (en línea). qkHold = panel fijo mientras se dicta
  qk: { text: LS.get('qkText', ''), from: LS.get('qkFrom', 'es'), to: LS.get('qkTo', 'en'), tr: null, hist: LS.get('qkHist', []), copied: null, mic: false }, qkHold: false,
  idleMode: LS.get('idleMode', 'lip'), glow: LS.get('glow', 'auto'), rainAlerts: LS.get('rainAlerts', true),
  // Notas: texto guardado en este equipo. notesFree = el usuario soltó el panel (por defecto, en Notas el panel queda fijo)
  notes: Notes.clean(LS.get('notes', [])), noteSel: LS.get('noteSel', null), noteQuery: '', noteAsk: null, noteCopied: false, noteErr: false, notesFree: false,
  music: { queue: [], idx: -1, playing: false, online: false, query: '', results: [], searching: false },
  menu: null, taskText: '', taskPick: null,
  // Samain versi Mac: volume sistem, Rak (Tray), kalender hari, cermin kamera, geser posisi lagu
  audio: null, shelf: LS.get('shelf', []), files: {}, dropping: false, calSel: null, mirror: null, scrub: null,
  cal: { status: 'loading', events: [], at: 0 },
  theme: LS.get('theme', 'classic'),
  // Lirik: hasil terakhir dari proses utama, kapan tampil (always/hover/click/off), dan geseran waktu per app (detik)
  lyrics: null, lyrMode: LS.get('lyricsMode', LS.get('lyrics', true) ? 'always' : 'off'), lyrOffset: LS.get('lyrOffset', {}),
};
let flashTimer = null;
// Panel fijo: lo fijó el usuario, o está en Notas (donde se escribe mientras se trabaja en otra ventana)
const pinnedNow = () => S.pinned || (S.tab === 'notes' && !S.notesFree) || (S.tab === 'quick' && S.qkHold);

/* ================= ukuran & bentuk ================= */

function presentation() {
  if (S.expanded) return 'expanded';
  if (S.flash) return 'flash';
  // Reposo: por defecto solo una línea fina; con "reloj siempre visible" la isla se queda mostrando hora/clima/música
  if (!S.hover && lyricOn() && S.lyrMode === 'always') return 'lyric';
  if (!S.hover && S.idleMode !== 'clock') return 'lip';
  if (S.hover && S.lyrMode === 'hover' && lyricOn()) return 'lyric';
  if (S.focus) return 'focus';
  if (S.media?.title) return 'music';
  if (S.timer) return 'timer';
  return 'idle';
}

const panelHeight = () => ({ notes: 400, quick: 300, music: 330, tasks: 330 }[S.tab] || 190);

function size(p = presentation()) {
  const sz = baseSize(p);
  // Kursor masuk pas lirik tampil: notch-nya nggak boleh lebih kecil dari liriknya. Kalau mengecil,
  // kursor di pinggir jadi "keluar" → lirik melebar lagi → masuk lagi → kedip terus.
  if (S.lyrMode === 'always' && ['idle', 'music', 'timer', 'focus'].includes(p) && lyricOn()) { const l = baseSize('lyric'); return { ...sz, w: Math.max(sz.w, l.w), h: Math.max(sz.h, l.h) }; }
  return sz;
}

function baseSize(p) {
  const bump = 12;
  const c = (w) => ({ w: w + bump, h: 24, r: 9, s: 7 });
  switch (p) {
    case 'lip': return { w: 150, h: 6, r: 3, s: 3 };
    case 'idle': return c(150);
    case 'music': return c(S.timer ? 268 : 248);
    case 'lyric': return { w: Math.min(LYR_MAX, Math.max(220, lyricWidth() + lyricChrome())), h: 26, r: 10, s: 7 };
    case 'timer': return c(168);
    case 'focus': return c(250);
    case 'flash': {
      const k = S.flash.kind;
      if (SMALL_FLASH.includes(k)) return { w: 232, h: 24, r: 9, s: 7 };
      const w = { track: 318, task: 340, rain: 318, focusEnd: 360, charging: 300, device: 330 }[k] || 300;
      return { w, h: k === 'charging' ? 58 : 60, r: 20, s: 10 };
    }
    default: {
      const h = panelHeight();
      // Dropdown yang kebuka: panel memanjang sementara biar pilihannya nggak kepotong (jendela tingginya 440)
      const need = S.menu?.h ? Math.min(424, S.menu.y + S.menu.h + 14) : 0;
      return { w: 760, h: Math.max(h, need), r: 26, s: 14 };
    }
  }
}

let lastKey = '', lastH = 0;
function render(force) {
  const p = presentation();
  $('#island').classList.toggle('yield', !!S.yielded && p !== 'flash');
  const sz = size(p);
  const island = $('#island');
  island.classList.toggle('closing', sz.h < lastH);
  lastH = sz.h;
  for (const [k, v] of Object.entries(sz)) island.style.setProperty('--' + k, v + 'px');
  // Isi panel tetap setinggi aslinya; ruang tambahan cuma buat dropdown
  island.style.setProperty('--ph', panelHeight() + 'px');
  island.classList.toggle('big', p === 'expanded' || p === 'flash');
  island.dataset.mode = p;
  island.classList.toggle('ghost', p === 'lip' && S.idleMode === 'hidden');
  // Brillo de color: sigue la portada de la canción (o un color fijo). Es una sombra estática: no gasta CPU en reposo.
  const gc = glowColor();
  island.classList.toggle('glow', !!gc && p !== 'lip');
  if (gc) island.style.setProperty('--glow', gc);
  // Latar panel Home ikut warna sampul, tipis aja
  const oldTint = (S.tab === 'home' || (S.tab === 'music' && !S.music.online)) && S.media?.title && S.tint;
  island.classList.toggle('tinted', p === 'expanded' && !!(gc || oldTint));
  if (S.tint) island.style.setProperty('--tint', S.tint);
  const tc = gc || S.tint;
  if (tc) $('.tint', island).style.background = gc
    ? `radial-gradient(110% 80% at 0% 0%, ${gc}66, transparent 62%), radial-gradient(90% 80% at 100% 100%, ${gc}40, transparent 68%)`
    : `linear-gradient(135deg, ${tc}38, ${tc}0d 45%, transparent 75%)`;
  const key = p === 'expanded' ? 'x:' + S.tab : p === 'flash' ? 'f:' + S.flash.kind + S.flash.id : p;
  if (force || key !== lastKey) {
    // Animasi masuk cuma pas pindah mode/tab. Bangun ulang di tab yang sama (mute, kalender, Rak, dll.)
    // tanpa animasi; kalau diputar ulang tiap kali, panel kelihatan kedip.
    const enter = key !== lastKey;
    const scroller = enter ? null : $('#content .scroll, #content .cards, #content .shelf');
    const keep = scroller ? scroller.scrollTop || scroller.scrollLeft : 0;
    // Lo que se está escribiendo en Notas no pierde el cursor ni el scroll si el panel se reconstruye
    const ae = document.activeElement;
    const keepEl = !enter && ae?.dataset?.keep != null ? { id: ae.id, a: ae.selectionStart, b: ae.selectionEnd, top: ae.scrollTop } : null;
    lastKey = key;
    $('#content').innerHTML = `<div class="view ${viewClass(p)}${enter ? ' enter' : ''}">${build(p)}</div>`;
    const again = scroller && $('#content .scroll, #content .cards, #content .shelf');
    if (again && keep) { if (again.scrollHeight > again.clientHeight) again.scrollTop = keep; else again.scrollLeft = keep; }
    afterBuild(p, enter);
    if (keepEl) {
      const el = $('#' + keepEl.id);
      if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(keepEl.a, keepEl.b); } catch {} el.scrollTop = keepEl.top; }
    }
  }
  live();
  // Area yang bisa diklik/hover (sisanya tembus ke app di belakang)
  const full = sz.w + sz.s * 2;
  const m = p === 'expanded' ? 6 : 0;
  nusa.setRect({ x: (CANVAS_W - full) / 2 - m, y: 0, w: full + m * 2, h: Math.max(sz.h, 8) + m });
}

/** Pop-up kecil seukuran notch (volume, baterai lemah, charger dicabut, timer selesai). */
const SMALL_FLASH = ['volume', 'low', 'unplug', 'done'];
const viewClass = (p) => p === 'flash' && SMALL_FLASH.includes(S.flash.kind) ? 'compact'
  : ({ expanded: 'panel', flash: 'pop', lip: '' }[p] ?? (p === 'idle' ? 'compact center' : 'compact'));

/* ================= isi ================= */

function build(p) {
  if (p === 'lip') return '';
  if (p === 'flash') return flashHTML(S.flash);
  if (p === 'expanded') return panelHTML();
  if (p === 'lyric') {
    const m = S.media;
    const art = m.art || m.hiArt;
    return `${art ? `<img class="art" src="${esc(art)}" alt="">` : `<span class="art"></span>`}<span class="lyr" data-live="lyric"></span>
      <span class="eq on"><i></i><i></i><i></i><i></i></span>${S.timer ? ringSVG('timer') : ''}`;
  }
  if (p === 'music') {
    const m = S.media;
    return `${m.art ? `<img class="art" src="${esc(m.art)}" alt="">` : `<span class="art"></span>`}<span class="t">${esc(m.title)}</span>
      <span class="eq ${m.playing ? 'on' : ''}"><i></i><i></i><i></i><i></i></span>${S.timer ? ringSVG('timer') : ''}`;
  }
  if (p === 'timer') return `${IC.timer}<span class="t"></span><span class="mono" style="color:#ff9f0a" data-live="timerLeft"></span>`;
  if (p === 'focus') return `<span data-live="focusRing"></span><span class="t">${esc(S.focus.phase === 'focus' ? S.focus.title || L('Focus') : L('Break'))}</span><span class="mono" data-live="focusLeft" style="color:${S.focus.phase === 'focus' ? 'var(--mint)' : 'var(--rest)'}"></span>`;
  return `<span data-live="idle"></span>`;
}

function afterBuild(p, enter) {
  // Cermin: kamera mati kalau panel ditutup / pindah tab
  if (S.mirror?.stream && (p !== 'expanded' || S.tab !== 'home')) stopMirror();
  const v = $('#mirror');
  if (v && S.mirror?.stream && v.srcObject !== S.mirror.stream) v.srcObject = S.mirror.stream;
  if (p !== 'expanded') return;
  if (S.tab === 'notes' && enter) $('#noteBody')?.focus();
  if (S.tab === 'quick' && enter) { const q = $('#qkIn'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  if (S.tab === 'home' && Date.now() - S.cal.at > 60000) loadCalendar();
  if (S.tab === 'music') { musicPoll(); lyrPaint(false); $('#musicQ')?.focus(); }
  if (S.tab === 'tasks') $('#taskIn')?.focus();
}

function ringSVG(kind) {
  let frac = 0, color = '#ff9f0a';
  if (kind === 'timer' && S.timer) frac = 1 - (S.timer.end - Date.now()) / S.timer.total;
  if (kind === 'focus' && S.focus) { frac = 1 - (S.focus.end - Date.now()) / S.focus.total; color = S.focus.phase === 'focus' ? '#5cdba8' : '#ffb85a'; }
  const C = 2 * Math.PI * 5;
  return `<svg class="ring" viewBox="0 0 13 13"><circle cx="6.5" cy="6.5" r="5" stroke="${color}" opacity=".25"/><circle cx="6.5" cy="6.5" r="5" stroke="${color}"
    stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.max(0, Math.min(1, frac)))}" stroke-linecap="round" transform="rotate(-90 6.5 6.5)"/></svg>`;
}

/* ---------- pop-up ---------- */

function flashHTML(f) {
  switch (f.kind) {
    case 'track':
      return `${S.media?.art ? `<img class="badge" src="${esc(S.media.art)}" style="border-radius:9px;object-fit:cover" alt="">` : `<span class="badge">${IC.music}</span>`}
        <span class="txt"><b>${esc(S.media?.title)}</b><small>${esc(S.media?.artist)}</small></span><span class="eq on" style="--tint:${S.tint || '#fff'}"><i></i><i></i><i></i><i></i></span>`;
    case 'task':
      return `<span class="badge" style="color:var(--mint)">${IC.bell}</span><span class="txt"><b>${esc(f.title)}</b><small>${L('Reminder · {time}', { time: esc(f.time) })}</small></span>
        <button class="cbtn" data-act="taskSnooze" data-id="${f.id}" title="${L('Snooze 10 minutes')}">${IC.clock}</button><button class="cbtn mint" data-act="taskDone" data-id="${f.id}" title="${L('Mark as done')}">${IC.check}</button>`;
    case 'rain':
      return `<span class="badge" style="color:#73bfff">${IC.umbrella}</span><span class="txt"><b>${L('Rain likely around {time}', { time: f.time })}</b><small>${L('{chance}% chance · bring an umbrella', { chance: f.chance })}</small></span>`;
    case 'focusEnd':
      return `<span class="badge" style="color:${f.rest ? 'var(--rest)' : 'var(--mint)'}">${f.rest ? IC.cup : IC.target}</span>
        <span class="txt"><b>${f.rest ? L('Break’s over') : L('Focus session done')}</b><small>${f.rest ? L('Ready for another round?') : `${L('{n} today', { n: focusToday() })}${f.title ? ' · ' + esc(f.title) : ''}`}</small></span>
        ${f.rest ? `<button class="pill" style="background:var(--mint)" data-act="focus">${IC.target} ${L('Focus')}</button>` : `<button class="pill" style="background:var(--rest)" data-act="break">${IC.cup} ${L('Break')}</button>`}
        <button class="cbtn" data-act="dismiss">${IC.x}</button>`;
    case 'charging': {
      const mins = S.battery?.toFull;
      const detail = mins > 0 ? (mins >= 60 ? L('{h} hr {m} min until full', { h: Math.floor(mins / 60), m: mins % 60 }) : L('{m} min until full', { m: mins })) : L('Connected to power');
      return `<span class="batt"><i id="battFill"></i>${IC.bolt}</span><span class="txt"><b>${L('Charging')}</b><small>${detail}</small></span><span class="big mono">${f.percent}%</span>`;
    }
    case 'device':
      return `<span class="badge">${IC.headphones}</span><span class="txt"><b>${esc(f.name)}</b><small class="mono">${esc(L(f.detail))}</small></span><span style="color:var(--green);font-size:16px">${IC.check}</span>`;
    case 'volume': return `<span data-live="volFlash" style="display:contents"></span>`;
    case 'low': return smallRow(IC.battLow, 'var(--late)', L('Low battery'), `${f.percent}%`, 'var(--late)');
    case 'unplug': return smallRow(IC.plug, 'var(--dim)', L('Charger removed'), `${f.percent}%`, '#fff');
    case 'done': return smallRow(IC.timer, '#ff9f0a', L('Time’s up'), '', '#ff9f0a');
  }
  return '';
}

const smallRow = (icon, tint, text, value, valueTint) =>
  `<span style="color:${tint};display:inline-flex">${icon}</span><span class="t">${text}</span><span class="mono" style="color:${valueTint}">${value}</span>`;

const spkIcon = (a) => !a || a.muted || a.vol === 0 ? IC.spk0 : a.vol < 0.34 ? IC.spk1 : IC.spk2;

function volFlashHTML() {
  const f = S.flash;
  if (f?.kind !== 'volume') return '';
  return `<span style="display:inline-flex;width:18px;justify-content:center">${spkIcon({ vol: f.level, muted: f.muted })}</span>
    <span class="vbar"><i style="width:${(f.muted ? 0 : f.level) * 100}%"></i></span>
    <span class="mono" style="width:38px;text-align:right">${f.muted ? L('Muted') : Math.round(f.level * 100) + '%'}</span>`;
}

function showFlash(f, seconds) {
  clearTimeout(flashTimer);
  // Volume yang digeser terus: isinya aja yang diganti, biar nggak animasi ulang tiap langkah
  if (f.kind === 'volume' && S.flash?.kind === 'volume') {
    Object.assign(S.flash, f);
    live();
    flashTimer = setTimeout(() => { S.flash = null; render(); }, seconds * 1000);
    return;
  }
  S.flash = { ...f, id: Math.random().toString(36).slice(2) };
  render();
  if (f.kind === 'charging') requestAnimationFrame(() => requestAnimationFrame(() => { const b = $('#battFill'); if (b) b.style.width = `${Math.round(36 * f.percent / 100)}px`; }));
  flashTimer = setTimeout(() => { S.flash = null; render(); }, seconds * 1000);
}

/* ---------- panel ---------- */

const TABS = [['home', 'Home', 'home'], ['music', 'Music', 'music'], ['tasks', 'Tasks', 'tasks'], ['notes', 'Notes', 'notes'], ['quick', 'Quick', 'bolt'], ['tray', 'Tray', 'tray'], ['clips', 'Clips', 'clips']];

function panelHTML() {
  const tabs = TABS.map(([k, label, ic]) => `<button class="tab ${S.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}" title="${L(label)}">${IC[ic]}${S.tab === k ? `<span>${L(label)}</span>` : ''}</button>`).join('');
  const timer = S.timer
    ? `<span style="color:#ff9f0a;font-size:12px" class="mono" data-live="timerLeft"></span><button class="chip" data-act="timerStop">${L('Stop')}</button>`
    : `<span style="color:var(--dim)">${IC.timer}</span>${[5, 15, 25].map((m) => `<button class="chip" data-act="timer" data-m="${m}">${m}m</button>`).join('')}`;
  const w = S.weather;
  const wx = w ? `<button class="chip" data-act="wxMenu" title="${esc(wxLabel(w.code))} · ${L('feels {n}°', { n: Math.round(w.feels) })}">${IC[wxIcon(w.code, w.day)]}<span class="mono">${Math.round(w.temp)}°</span></button>` : '';
  const b = S.battery;
  const batt = b ? `<span class="bicon ${b.charging ? 'chg' : b.level <= 20 ? 'low' : ''}" title="${b.level}%${b.charging ? ' · ' + L('charging') : ''}"><i style="width:${Math.max(8, b.level)}%"></i>${b.charging ? IC.bolt : ''}</span>
    <span class="mono" style="font-size:11px;font-weight:500">${b.level}%</span>` : '';
  const vol = S.audio ? `<span class="vol" title="${esc(S.audio.name)}"><button data-act="muteToggle" title="${S.audio.muted ? L('Unmute') : L('Mute')}">${spkIcon(S.audio)}</button>
    <span class="vtrack" id="volTrack" data-live="volLevel"></span></span><span class="sep"></span>` : '';
  return `<div class="top">${tabs}<span class="sp"></span>${vol}${timer}<span class="sep"></span>${wx}${batt}
      <button class="ibtn ${pinnedNow() ? 'on' : ''}" data-act="pin" title="${pinnedNow() ? L('Unpin panel') : L('Keep panel open')}">${pinnedNow() ? IC.lock : IC.unlock}</button>
      <button class="ibtn" data-act="gear" title="${L('Settings')}">${IC.gear}</button></div>
    <div class="body">${({ home: homeHTML, music: musicHTML, tasks: tasksHTML, tray: trayHTML, notes: notesHTML, quick: quickHTML, clips: clipsHTML }[S.tab] || homeHTML)()}</div>
    ${S.menu ? menuHTML() : ''}`;
}

/* ---------- Home ---------- */

/** Sampul + ikon app sumber di pojoknya; diklik = buka app yang lagi muter. */
function coverHTML(m, cls = 'cover') {
  const src = m.hiArt || m.art;
  const img = src ? `<img class="${cls}" src="${esc(src)}" alt=""${m.hiArt && m.art ? ` data-fallback="${esc(m.art)}"` : ''}>` : `<span class="${cls} empty">${IC.music}</span>`;
  return `<span class="cwrap" ${m.path || m.source ? `data-act="openSource" title="${L('Open {app}', { app: esc(m.app || L('app')) })}"` : ''}>${img}${m.icon ? `<img class="appic" src="${esc(m.icon)}" alt="">` : ''}</span>`;
}

// Sampul HD gagal dimuat (offline dll.): balik ke sampul kecil dari Windows
document.addEventListener('error', (e) => { const f = e.target?.dataset?.fallback; if (f) { delete e.target.dataset.fallback; e.target.src = f; } }, true);

const seekable = (m) => m?.duration > 0 && !m.noTimeline && m.canSeek !== false;

function homeHTML() {
  const m = S.media;
  const music = m?.title
    ? `<div class="np">${coverHTML(m)}
        <div class="col" style="flex:1"><b>${esc(m.title)}</b>${m.album ? `<small>${esc(m.album)}</small>` : ''}<small>${esc(m.artist)}</small>
        <div class="ctl"><button data-act="mprev" title="${L('Previous')}">${IC.prev}</button><button class="main" data-act="mtoggle" title="${L('Play/Pause')}">${m.playing ? IC.pause : IC.play}</button><button data-act="mnext" title="${L('Next')}">${IC.next}</button></div>
        ${m.duration && !m.noTimeline ? `<div class="bar ${seekable(m) ? 'seek' : ''}" data-live="mbar"></div>` : ''}</div></div><div class="homelyr" data-live="homeLyric"></div>`
    : `<div class="note">${IC.music}<span>${L('Nothing playing')}</span></div>`;
  return `<div class="col" style="width:250px;justify-content:center">${music}</div><div class="vline"></div>
    <div class="col" style="flex:1">${calendarHTML()}</div><div class="vline"></div>
    <div class="col wxcol" style="width:168px;justify-content:center">
      ${S.mirror?.stream ? `<video id="mirror" autoplay muted playsinline></video>` : `<div class="col" data-live="wxCard"></div>`}
      <button class="mirror-btn ${S.mirror?.stream ? 'on' : ''}" data-act="mirror" title="${S.mirror?.stream ? L('Close mirror') : S.mirror?.denied ? L('Camera blocked — allow it in Windows Settings › Privacy › Camera') : L('Mirror (camera)')}">${S.mirror?.stream ? IC.x : S.mirror?.denied ? IC.videoOff : IC.video}</button>
    </div>`;
}

/* Kalender: strip 7 hari kayak versi Mac. Isinya event dari kalender Windows (akun di Settings › Accounts /
   app Calendar bawaan), ditambah tugas Nusa yang jatuh tempo di hari itu dan sholat berikutnya kalau hari ini. */
const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

async function loadCalendar() {
  if (!isWin) { S.cal = { status: 'off', events: [], at: Date.now() }; return; }
  const from = +dayStart(Date.now()) - 2 * 86400000;
  const r = await nusa.calendar(from, 7);
  S.cal = { status: r?.error === 'denied' ? 'denied' : r?.error ? 'error' : 'ok', events: r?.events || [], calendars: r?.calendars || 0, at: Date.now() };
  if (S.expanded && S.tab === 'home') live();
}

function calendarHTML() {
  const today = dayStart(new Date());
  const sel = S.calSel && +dayStart(S.calSel) ? dayStart(S.calSel) : today;
  const days = [-2, -1, 0, 1, 2, 3, 4].map((k) => new Date(+today + k * 86400000 + 3600000 * 2)).map(dayStart);
  const fmt = (d, o) => d.toLocaleDateString(locale(), o);
  return `<div class="cal-head"><b>${fmt(sel, { month: 'short' })}</b>${days.map((d) => {
    const isToday = +d === +today, isSel = +d === +sel, past = d < today;
    return `<button class="day ${isSel ? 'on' : ''} ${isToday ? 'today' : past ? 'past' : ''}" data-act="calDay" data-t="${+d}" title="${fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}">
      <small>${fmt(d, { weekday: 'short' }).slice(0, 3).toUpperCase()}</small><b class="mono">${d.getDate()}</b></button>`;
  }).join('')}</div><div class="cal-list" data-live="agenda"></div>`;
}

function agendaHTML() {
  const now = new Date(), today = dayStart(now);
  const sel = S.calSel ? dayStart(S.calSel) : today;
  const end = +sel + 86400000;
  const rows = [];
  // Event kalender Windows yang nyentuh hari ini (acara seharian / lewat tengah malam ikut kehitung)
  for (const e of S.cal.events) {
    const until = e.start + Math.max(1, e.minutes) * 60000;
    if (e.start >= end || until <= +sel) continue;
    rows.push({ color: e.color || '#0a85ff', title: e.title || L('Untitled'), time: e.allDay ? L('All day') : hhmm(new Date(e.start)), at: e.allDay ? +sel - 1 : e.start, done: !e.allDay && until < +now });
  }
  for (const t of S.tasks) {
    if (t.done || !t.due) continue;
    const late = t.due < +now;
    if ((t.due >= +sel && t.due < end) || (+sel === +today && late)) rows.push({ color: late ? 'var(--late)' : 'var(--rest)', title: t.title, time: late ? L('Overdue') : hhmm(new Date(t.due)), at: t.due, late });
  }
  rows.sort((a, b) => a.at - b.at);
  if (S.cal.status === 'denied' && !rows.length) return `<button class="note" data-act="calSettings" style="gap:3px">${IC.calendar}<span>${L('Allow calendar access in Settings')}</span></button>`;
  if (!rows.length) return `<div class="note" style="gap:3px">${IC.calendar}<span>${+sel === +today ? L('No more events today') : L('No events')}</span></div>`;
  return rows.slice(0, 4).map((r) => `<div class="ev ${r.late ? 'late' : r.done ? 'done' : ''}"><i style="background:${r.color}"></i><span>${esc(r.title)}</span><em class="mono">${r.time}</em></div>`).join('');
}

/** Ciudad del clima: toca para cambiarla (o volver a la ubicación automática). */
const placeBtn = () => `<button class="place-btn" data-act="cityMenu" title="${S.autoPlace ? L('Current location') : L('Chosen city')}">${S.autoPlace ? `<span style="color:var(--mint);display:inline-flex">${IC.pin}</span>` : IC.pin} ${S.autoPlace && S.locating && !LS.get('autoPlace', null) ? L('Locating…') : esc(L(S.place.name))}</button>`;

function wxCardHTML() {
  const w = S.weather;
  if (!w) return `<div class="note"><span>${L('Loading weather…')}</span></div>${placeBtn()}`;
  const hours = w.hours.filter((h) => h.time > Date.now()).slice(0, 4);
  return `<div class="wx" style="display:flex;align-items:center;gap:8px">${IC[wxIcon(w.code, w.day)]}<b>${Math.round(w.temp)}°</b></div>
    <small style="color:var(--dim);font-size:11.5px">${wxLabel(w.code)} · ${L('feels {n}°', { n: Math.round(w.feels) })}</small>
    ${placeBtn()}
    <div class="wx-hours">${hours.map((h) => `<div>${hhmm(new Date(h.time), S.place.tz)}${IC[wxIcon(h.code, true)]}<b class="${h.rain >= 30 ? 'wet' : ''}">${h.rain >= 30 ? h.rain + '%' : Math.round(h.temp) + '°'}</b></div>`).join('')}</div>`;
}

/* ---------- Music ---------- */
// Senandung jalan → antrean + cari lagu. Nggak jalan → pemutar dari app apa aja (Spotify, browser, Media Player, dll).

function musicHTML() {
  const mu = S.music;
  if (!mu.online) return `<div class="col" style="flex:1">${systemPlayerHTML()}</div>`;
  const head = `<div class="field">${IC.search}<input id="musicQ" placeholder="${L('Search songs, artists…')}" value="${esc(mu.query)}" autocomplete="off" spellcheck="false"></div>`;
  let list;
  if (mu.query.trim() && mu.searching && !mu.results.length) list = `<div class="note"><span>${L('Searching…')}</span></div>`;
  else {
    const rows = mu.query.trim() ? mu.results : mu.queue;
    list = rows.length
      ? `<span class="label">${mu.query.trim() ? L('Results') : L('Up next')}</span><div class="scroll" style="margin-top:4px">${rows.map((s, k) => songRow(s, k, !mu.query.trim())).join('')}</div>`
      : `<div class="note">${IC.music}<span>${mu.query.trim() ? L('No songs found.') : L('Nothing queued in Senandung yet.')}</span></div>`;
  }
  return `<div class="mwrap"><div class="col" style="flex:1;gap:10px">${head}${list}</div><div class="lyrwrap" id="lyrCol">${lyricsHTML()}</div></div>`;
}

function systemPlayerHTML() {
  const m = S.media;
  if (!m?.title) return `<div class="note">${IC.music}<b>${L('Nothing playing')}</b><span>${L('Play something in Spotify, YouTube, or any music app — it’ll show up here.')}</span></div>`;
  const timeline = m.duration && !m.noTimeline;
  const col = lyricsHTML();
  return `<div class="np big ${col ? 'haslyr' : ''}">${coverHTML(m)}
    <div class="col" style="flex:1;min-width:0">
      ${m.app ? `<span class="label">${m.playing ? L('Playing') : L('Paused')} · ${esc(m.app)}</span>` : ''}
      <b>${esc(m.title)}</b><small>${esc(m.artist)}</small>${m.album ? `<small>${esc(m.album)}</small>` : ''}
      <div class="ctl"><button data-act="mprev" title="${L('Previous')}">${IC.prev}</button><button class="main" data-act="mtoggle" title="${L('Play/Pause')}">${m.playing ? IC.pause : IC.play}</button><button data-act="mnext" title="${L('Next')}">${IC.next}</button></div>
      ${timeline ? `<div class="bar ${seekable(m) ? 'seek' : ''}" data-live="mbar"></div><div class="times mono" data-live="mtime"></div>` : ''}
      ${lyricsNote()}
    </div>${col}</div>`;
}

function songRow(s, k, queue) {
  const now = queue && s.i === S.music.idx;
  const art = s.art ? (s.art.startsWith('/') ? 'http://127.0.0.1:5560' + s.art : 'http://127.0.0.1:5560/api/yt/img?u=' + encodeURIComponent(s.art)) : '';
  return `<div class="row ${now ? 'now' : ''}" data-act="${queue ? 'mjump' : 'mplay'}" data-k="${k}">
    ${art ? `<img class="cover" src="${esc(art)}" loading="lazy" alt="">` : `<span class="cover"></span>`}
    <span class="t"><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span>
    ${now ? `<span style="color:var(--mint)">${IC.wave}</span>` : ''}${s.duration ? `<span class="d">${clock(s.duration)}</span>` : ''}
    ${queue ? '' : `<button class="small-btn hov" data-act="mqueue" data-k="${k}" title="${L('Play next')}">${IC.plus}</button>`}</div>`;
}

let musicTimer = null, searchTimer = null;
async function musicPoll() {
  clearTimeout(musicTimer);
  if (!S.expanded || S.tab !== 'music') return;
  const st = await nusa.senandung('GET', '/api/remote/state');
  const mu = S.music;
  const was = JSON.stringify([mu.online, mu.idx, mu.queue.length, mu.playing]);
  mu.online = !!st;
  if (st) { mu.queue = st.queue || []; mu.idx = st.idx; mu.playing = st.playing; }
  if (JSON.stringify([mu.online, mu.idx, mu.queue.length, mu.playing]) !== was && !mu.query.trim()) { refreshBody(); render(); }
  musicTimer = setTimeout(musicPoll, 1500);
}

function musicSearch() {
  clearTimeout(searchTimer);
  const q = S.music.query.trim();
  if (!q) { S.music.results = []; return refreshBody(); }
  S.music.searching = true;
  searchTimer = setTimeout(async () => {
    const res = await nusa.senandung('GET', `/api/yt/search?q=${encodeURIComponent(q)}&type=songs`);
    if (S.music.query.trim() !== q) return;
    S.music.results = (res || []).filter((x) => x.vid).slice(0, 25);
    S.music.searching = false;
    refreshBody();
  }, 400);
}

/** Ganti isi panel tanpa ngerusak kolom input yang lagi diketik. */
function refreshBody() {
  if (!S.expanded) return;
  const body = $('.body');
  if (!body) return;
  if (S.tab === 'music') {
    const field = $('.field', body);
    const html = musicHTML();
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const fresh = tmp.firstElementChild;
    // Kolom cari yang lama dipertahanin biar ketikan & fokus nggak ilang
    const slot = $('.field', fresh);
    if (field && slot) slot.replaceWith(field);
    const top = $('#lyr')?.scrollTop;
    body.replaceChildren(fresh);
    if (top && $('#lyr')) $('#lyr').scrollTop = top;
    lyrPaint(false);
    live();
  } else if (S.tab === 'tasks') {
    const list = $('#taskList');
    if (list) list.innerHTML = taskListHTML();
    const count = $('#taskCount');
    if (count) count.outerHTML = taskCountHTML();
  } else render(true);
  live();
}

/* ---------- Tasks ---------- */

const saveTasks = () => LS.set('tasks', S.tasks);
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function dueText(d) {
  const now = new Date(), t = hhmm(d);
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86400000);
  if (diff === 0) return L('Today {time}', { time: t });
  if (diff === 1) return L('Tomorrow {time}', { time: t });
  if (diff === -1) return L('Yesterday {time}', { time: t });
  return `${d.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' })} · ${t}`;
}

function quickPicks() {
  const now = new Date();
  const tonight = new Date(now); tonight.setHours(20, 0, 0, 0);
  const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1); tomorrow.setHours(9, 0, 0, 0);
  return [[L('In 30 min'), +now + 1800000], [L('In 1 hour'), +now + 3600000], ...(tonight - now > 3600000 ? [[L('Tonight 20:00'), +tonight]] : []), [L('Tomorrow 09:00'), +tomorrow]];
}

function taskCountHTML() {
  const open = S.tasks.filter((t) => !t.done), late = open.filter((t) => t.due && t.due < Date.now()).length;
  return `<span id="taskCount" style="font-size:11px;color:${late ? 'var(--late)' : 'var(--dim)'}">${L('{n} to do', { n: open.length })}${late ? ` · ${L('{n} overdue', { n: late })}` : ''}</span>`;
}

function tasksHTML() {
  const preview = S.taskPick?.[1] ?? TaskParser.parse(S.taskText).due;
  return `<div class="col" style="flex:1;gap:10px">
    <div class="field"><span class="ic mint">${IC.plus}</span><input id="taskIn" placeholder="${L('Add a task… “Rapat QC besok jam 9”')}" value="${esc(S.taskText)}" autocomplete="off" spellcheck="false">
      <span id="taskPreview">${S.taskText && preview ? `<span class="chip on">${IC.bell}${dueText(new Date(preview))}</span>` : ''}</span></div>
    <div class="chips">${quickPicks().map(([l, t]) => `<button class="chip ${S.taskPick?.[0] === l ? 'on' : ''}" data-act="pick" data-l="${l}" data-t="${t}">${l}</button>`).join('')}
      <span class="sp"></span>${S.focus ? `<button class="chip on" data-act="focusStop">${S.focus.phase === 'focus' ? L('Stop focus') : L('Skip break')}</button>`
      : `<button class="chip" data-act="focus">${IC.target} ${L('Focus 25m')}${focusToday() ? ` · ${L('{n} today', { n: focusToday() })}` : ''}</button>`}${taskCountHTML()}</div>
    <div class="scroll" id="taskList">${taskListHTML()}</div></div>`;
}

function taskListHTML() {
  if (!S.tasks.length) return `<div class="note">${IC.tasks}<b>${L('Nothing to do')}</b><span>${L('Type a task with a time, like “Rapat QC besok jam 9” or “Call Budi in 30 min”.')}</span></div>`;
  const now = Date.now();
  const sorted = [...S.tasks].sort((a, b) => (a.done - b.done) || ((a.due ?? Infinity) - (b.due ?? Infinity)) || (a.created - b.created));
  return sorted.map((t) => {
    const late = !t.done && t.due && t.due < now;
    return `<div class="row ${t.done ? 'done' : ''}"><button class="check ${t.done ? 'on' : ''}" data-act="taskToggle" data-id="${t.id}">${t.done ? IC.check : ''}</button>
      <span class="t"><b>${esc(t.title)}</b></span>${t.due ? `<span class="d ${late ? 'late' : ''}">${late ? L('Overdue · ') : ''}${dueText(new Date(t.due))}</span>` : ''}
      ${t.done ? '' : `<button class="small-btn mint hov ${S.focus?.taskId === t.id ? 'keep' : ''}" data-act="focusTask" data-id="${t.id}" title="${L('Focus on this for 25 minutes')}">${IC.target}</button>`}
      <button class="small-btn hov" data-act="taskDel" data-id="${t.id}" title="${L('Delete')}">${IC.x}</button></div>`;
  }).join('');
}

function addTask() {
  const r = TaskParser.parse(S.taskText);
  if (!r.title) return;
  S.tasks.push({ id: uid(), title: r.title, due: S.taskPick ? S.taskPick[1] : r.due ? +r.due : null, done: false, notified: false, created: Date.now() });
  S.taskText = ''; S.taskPick = null;
  saveTasks();
  render(true);
}

function checkTasks() {
  const now = Date.now();
  S.tasks = S.tasks.filter((t) => !(t.done && t.doneAt && now - t.doneAt > 86400000));
  const t = S.tasks.find((x) => !x.done && !x.notified && x.due && x.due <= now);
  if (!t) return;
  t.notified = true;
  saveTasks();
  chime([880, 1320]);
  if (!pinnedNow()) S.expanded = false;
  showFlash({ kind: 'task', id: t.id, title: t.title, time: dueText(new Date(t.due)) }, 30);
}

/* ---------- Ubicación (clima y hora) ---------- */

/** Cambiar de lugar: el clima se vuelve a pedir. */
function setPlace(p) {
  S.place = p;
  loadWeather();
  render(true);
}

/** Modo "Current location": se pide la ubicación al proceso principal (Windows Location → cadena de respaldo por IP). */
async function locateUser() {
  if (!S.autoPlace || S.locating) return;
  S.locating = true;
  const r = await nusa.locate().catch(() => null);
  S.locating = false;
  if (!S.autoPlace) return; // se eligió una ciudad a mano mientras tanto
  if (!r) return render(true);
  // Un cambio de menos de ~3 km (el WiFi a veces da un punto algo distinto) = mismo lugar: no se cambia el nombre
  const last = LS.get('autoPlace', null);
  const near = last && last.tz === r.tz && Math.abs(last.lat - r.lat) < 0.03 && Math.abs(last.lon - r.lon) < 0.03;
  if (!near) LS.set('autoPlace', r);
  const p = Place.place(near ? last : r);
  if (p.name !== S.place.name || p.lat !== S.place.lat || p.lon !== S.place.lon || p.tz !== S.place.tz) setPlace(p);
  else render(true);
}

/** Bunyi pengingat kecil, dibikin langsung (nggak perlu file suara). */
function chime(freqs) {
  try {
    const ctx = new AudioContext();
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.16;
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1);
    });
    setTimeout(() => ctx.close(), 2500);
  } catch {}
}

/* ---------- Notas ---------- */
// Pega el texto que estás estudiando, ponle un título y consúltalo mientras lees en Word o PDF.
// Todo se guarda en este equipo (localStorage de la app); nada sale a internet.

let noteSaveTimer = null, noteAskTimer = null;
function saveNotes() {
  clearTimeout(noteSaveTimer); noteSaveTimer = null;
  try { localStorage.setItem('nusa.notes', JSON.stringify(S.notes)); S.noteErr = false; } catch { S.noteErr = true; }
  const meta = $('#noteMeta');
  if (meta) meta.innerHTML = noteMetaHTML();
}
const saveNotesSoon = () => { clearTimeout(noteSaveTimer); noteSaveTimer = setTimeout(saveNotes, 400); };
const curNote = () => S.notes.find((n) => n.id === S.noteSel) || null;

const noteWhen = (n) => { const d = new Date(n.updated); return d.toDateString() === new Date().toDateString() ? hhmm(d) : d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' }); };

function noteMetaHTML() {
  const n = curNote();
  if (!n) return '';
  if (S.noteErr) return `<span style="color:var(--late)">${L('Could not save — storage is full')}</span>`;
  const st = Notes.stats(n.body);
  return `${L('{n} words', { n: st.words })} · ${L('{n} characters', { n: st.chars })}`;
}

function noteListHTML() {
  const list = Notes.search(Notes.sort(S.notes), S.noteQuery);
  if (!list.length) return `<div class="note"><span>${S.noteQuery ? L('No notes match.') : ''}</span></div>`;
  return list.map((n) => {
    const pre = Notes.preview(n);
    return `<button class="n-item ${n.id === S.noteSel ? 'on' : ''}" data-act="noteOpen" data-id="${n.id}"><b>${esc(Notes.label(n) || L('Untitled note'))}</b>
      <small><span class="mono">${noteWhen(n)}</span>${pre ? ' · ' + esc(pre) : ''}</small></button>`;
  }).join('');
}

function noteEditorHTML(n) {
  const ask = S.noteAsk === n.id;
  // El salto de línea tras <textarea> es obligatorio: el navegador descarta el primero (así no se pierde uno del texto)
  return `<input id="noteTitle" class="n-title" data-keep value="${esc(n.title)}" placeholder="${L('Title')}" autocomplete="off" spellcheck="false">
    <textarea id="noteBody" class="n-body" data-keep placeholder="${L('Paste or write here…')}">\n${esc(n.body)}</textarea>
    <div class="n-foot"><span id="noteMeta">${noteMetaHTML()}</span><span class="sp"></span>
      <button class="chip ${S.noteCopied ? 'okpop' : ''}" data-act="noteCopy">${S.noteCopied ? IC.check : IC.clips} ${S.noteCopied ? L('Copied') : L('Copy')}</button>
      <button class="chip ${ask ? 'warn' : ''}" data-act="noteDel">${IC.x} ${ask ? L('Click again to delete') : L('Delete')}</button></div>`;
}

function notesHTML() {
  if (!curNote() && S.notes.length) S.noteSel = Notes.sort(S.notes)[0].id;
  const n = curNote();
  return `<div class="notes">
    <div class="n-side">
      <div class="n-bar"><div class="field">${IC.search}<input id="noteQ" placeholder="${L('Search notes…')}" value="${esc(S.noteQuery)}" autocomplete="off" spellcheck="false"></div>
        <button class="cbtn mint" data-act="noteNew" title="${L('New note')}">${IC.plus}</button></div>
      <div class="scroll" id="noteList">${noteListHTML()}</div></div>
    <div class="n-main">${n ? noteEditorHTML(n)
      : `<div class="note">${IC.notes}<b>${L('No notes yet')}</b><span>${L('Create one to paste the text you are studying.')}</span><button class="chip on" data-act="noteNew">${IC.plus} ${L('New note')}</button></div>`}</div></div>`;
}

/* ---------- Rápido: calculadora, conversiones y traducción ---------- */
const QK_LANGS = { es: 'Spanish', en: 'English', pt: 'Portuguese', fr: 'French', it: 'Italian', de: 'German' };
const qkCalc = () => Quick.calc(S.qk.text, locale());
const decodeHTML = (t) => { const a = document.createElement('textarea'); a.innerHTML = t; return a.value; };

function qkOutHTML() {
  const q = S.qk, r = qkCalc();
  const copyBtn = (val, k) => `<button class="chip ${q.copied === k ? 'okpop' : ''}" data-act="qkCopy" data-k="${k}" data-v="${esc(val)}">${q.copied === k ? IC.check : IC.clips} ${q.copied === k ? L('Copied') : L('Copy')}</button>`;
  const hist = q.hist.length ? `<div class="qk-hist"><span class="label">${L('Recent')}</span>${q.hist.map((h, i) =>
    `<button class="chip" data-act="qkHist" data-i="${i}" title="${esc(h.q)}">${esc(h.q)} = ${esc(h.a)}</button>`).join('')}</div>` : '';
  if (r) return `<div class="qk-res"><small>${esc(r.from || q.text.trim())} =</small><b class="mono">${esc(r.text)}</b>
      <div class="chips">${copyBtn(r.text.replace(/\s.*$/, '').trim(), 'calc')}<span class="hintk">${L('Enter saves it to Recent')}</span></div></div>${hist}`;
  if (!q.text.trim()) return `<div class="qk-help">${[['12*3+5', '41'], ['15% de 200', '30'], ['10 km a millas', '6,2137 mi'], ['37 c a f', '98,6 °F']].map(([a, b]) =>
      `<button class="chip" data-act="qkTry" data-q="${esc(a)}">${esc(a)} <span style="color:var(--faint)">→ ${esc(b)}</span></button>`).join('')}
      <span class="hintk">${L('Anything else you type gets translated.')}</span></div>${hist}`;
  const tr = q.tr;
  const body = tr === 'busy' ? `<span class="hintk">${L('Translating…')}</span>`
    : tr?.error ? `<span style="color:var(--late)">${L({ quota: 'Daily free translation limit reached — try again tomorrow', network: 'No connection — check your internet', service: 'The translation service did not answer — try again', input: 'Nothing to translate' }[tr.error] || 'Error')}</span>`
    : tr?.text ? `<div class="qk-tr scroll">${esc(tr.text)}</div>` : `<span class="hintk">${L('Press Enter to translate')}</span>`;
  return `<div class="qk-bar"><button class="chip" data-act="qkLangMenu" data-w="from">${L(QK_LANGS[q.from])} ${IC.chevron}</button>
      <button class="cbtn qk-swap" data-act="qkSwap" title="${L('Swap languages')}">${IC.swap}</button>
      <button class="chip" data-act="qkLangMenu" data-w="to">${L(QK_LANGS[q.to])} ${IC.chevron}</button><span class="sp"></span>
      ${tr?.text ? copyBtn(tr.text, 'tr') : ''}<button class="chip on" data-act="qkTranslate">${L('Translate')}</button></div>${body}`;
}
const qkPaint = () => { const o = $('#qkOut'); if (o) o.innerHTML = qkOutHTML(); };

function quickHTML() {
  const q = S.qk;
  return `<div class="qk"><div class="qk-in ${q.mic ? 'live' : ''}">
      <textarea id="qkIn" data-keep rows="2" placeholder="${L('A sum (12*3+5), a conversion (10 km a millas) or text to translate…')}" spellcheck="false">\n${esc(q.text)}</textarea>
      <button class="cbtn ${q.mic ? 'mint' : ''}" data-act="qkMic" title="${L('Dictate with your voice (Windows: Win+H)')}">${IC.mic}</button>
      ${q.text ? `<button class="cbtn" data-act="qkClear" title="${L('Clear')}">${IC.x}</button>` : ''}</div>
    ${q.mic ? `<div class="hintk qk-mic">${L('Speak now — Windows voice typing writes into the box. If nothing opens, press Win+H.')}</div>` : ''}
    <div id="qkOut" class="qk-out">${qkOutHTML()}</div></div>`;
}

let qkSaveTimer = null, qkSeq = 0;
function qkSet(text) {
  S.qk.text = text; S.qk.tr = null;
  clearTimeout(qkSaveTimer); qkSaveTimer = setTimeout(() => LS.set('qkText', S.qk.text), 500);
}
async function qkTranslate() {
  const q = S.qk, text = q.text.trim();
  if (!text) return;
  const seq = ++qkSeq;
  q.tr = 'busy'; qkPaint();
  const r = await (nusa.translate ? nusa.translate(text, q.from, q.to) : Promise.resolve({ error: 'service' })).catch(() => ({ error: 'network' }));
  if (seq !== qkSeq || q.text.trim() !== text) return;
  q.tr = r?.text ? { text: decodeHTML(r.text) } : { error: r?.error || 'service' };
  qkPaint();
}
function qkEnter() {
  const r = qkCalc();
  if (!r) return qkTranslate();
  const item = { q: S.qk.text.trim().slice(0, 40), a: r.text };
  S.qk.hist = [item, ...S.qk.hist.filter((h) => h.q !== item.q)].slice(0, 6);
  LS.set('qkHist', S.qk.hist);
  qkPaint();
}

/* ---------- Clips ---------- */

function clipsHTML() {
  if (!S.clips.length) return `<div class="note">${IC.clips}<span>${L('Text you copy will appear here')}</span></div>`;
  return `<div class="cards" style="flex:1">${S.clips.map((c, i) => `<button class="card ${S.copied === i ? 'ok' : ''}" data-act="copy" data-i="${i}"><p>${esc(c.trim())}</p><small>${S.copied === i ? L('Copied') : L('{n} characters', { n: c.length })}</small></button>`).join('')}</div>`;
}

/* ---------- Rak (Tray): file yang ditaruh buat nanti ---------- */

const midTrim = (s, n = 16) => s.length <= n ? s : s.slice(0, Math.ceil(n / 2) - 1) + '…' + s.slice(-(Math.floor(n / 2)));

function trayHTML() {
  const items = S.shelf;
  const inner = items.length
    ? `<div class="shelf">${items.map((p, i) => {
        const f = S.files[p];
        return `<div class="sitem" draggable="true" data-act="fileOpen" data-i="${i}" title="${esc(p)}\n${L('Click to open · drag out to use')}">
          ${f?.icon ? `<img src="${esc(f.icon)}" alt="">` : `<span class="ph">${IC.clips}</span>`}<small>${esc(midTrim(f?.name || p.split(/[\\/]/).pop()))}</small>
          <button class="rm" data-act="fileRemove" data-i="${i}" title="${L('Remove from Tray')}">${IC.xCircle}</button></div>`;
      }).join('')}</div>
      <div class="shelf-side"><button class="sbtn" data-act="fileShow" title="${L('Show the last file in its folder')}">${IC.clips}<span>${L('Show')}</span></button>
        <button class="sbtn" data-act="trayClear" title="${L('Remove everything from Tray')}">${IC.x}<span>${L('Clear|tray')}</span></button></div>`
    : `<div class="note">${IC.trayIn}<span>${L('Drop files here to keep them for later')}</span></div>`;
  return `<div class="drop ${S.dropping ? 'on' : ''}">${inner}</div>`;
}

async function addToShelf(p) {
  if (!p || S.shelf.includes(p)) return;
  const info = await nusa.fileInfo(p);
  if (!info) return;
  S.files[p] = info;
  S.shelf = [...S.shelf, p];
  LS.set('shelf', S.shelf);
  if (S.expanded && S.tab === 'tray') render(true);
}

function removeFromShelf(p) {
  S.shelf = S.shelf.filter((x) => x !== p);
  LS.set('shelf', S.shelf);
  render(true);
}

/** Pas nyala: ambil ikon tiap file, yang udah dihapus/dipindah dibuang dari Rak. */
async function loadShelf() {
  const keep = [];
  for (const p of S.shelf) {
    const info = await nusa.fileInfo(p);
    if (info) { S.files[p] = info; keep.push(p); }
  }
  S.shelf = keep;
  LS.set('shelf', keep);
  if (S.expanded && S.tab === 'tray') render(true);
}

/* ---------- menu kecil di dalam panel ---------- */

function menuHTML() {
  const m = S.menu;
  const item = (label, act, data, on) => `<button class="${on ? 'on' : ''}" data-act="${act}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${esc(label)}</button>`;
  let body = '';
  if (m.type === 'qkLang') body = Object.entries(QK_LANGS).map(([k, n]) => item(L(n), 'qkLang', { w: m.which, l: k }, S.qk[m.which] === k)).join('');
  if (m.type === 'idle') body = `<div class="h">${L('Idle display')}</div>` + IDLE_MODES.map(([k, l]) => item(L(l), 'idleSet', { m: k }, k === S.idleMode)).join('');
  if (m.type === 'glow') body = `<div class="h">${L('Glow')}</div>` + GLOWS.map(([k, l]) => item(L(l), 'glowSet', { g: k }, k === S.glow)).join('');
  if (m.type === 'place') body = `<div class="ms"><input id="placeQ" data-keep value="${esc(S.placeQ)}" placeholder="${L('Type your town or city…')}" autocomplete="off" spellcheck="false"></div><div id="placeList">${placeListHTML()}</div>`;
  if (m.type === 'city') body = item(L('Search another place…'), 'placeOpen', {}, false)
    + (LS.get('city') === 'custom' && LS.get('customPlace', null) ? item(LS.get('customPlace').name, 'cityCustom', {}, !S.autoPlace && S.place.name === LS.get('customPlace').name) : '') + item(S.autoPlace ? (S.locating ? L('Current location · locating…') : L('Current location · {name}', { name: L(S.place.name) })) : L('Current location'), 'cityAuto', {}, S.autoPlace)
    + `<div class="h">${L('Cities')}</div>` + Place.CITIES.map((c) => item(`${c.name} · ${c.zone}`, 'city', { c: c.name }, !S.autoPlace && c.name === S.place.name)).join('');
  if (m.type === 'lyrics') body = `<div class="h">${L('Show lyrics in the notch')}</div>` + LYR_MODES.map(([k, l]) => item(L(l), 'lyrMode', { m: k }, k === S.lyrMode)).join('');
  if (m.type === 'theme') body = BUILTIN_THEMES.map((t) => item(L(t.name), 'theme', { id: t.id }, t.id === S.theme)).join('');
  if (m.type === 'lang') body = Object.entries(I18n.LANGS).map(([k, name]) => item(name, 'lang', { l: k }, k === I18n.lang)).join('');
  if (m.type === 'gear') body = item(L('Theme · {name}', { name: L(themeById(S.theme).name) }), 'themeMenu', {}, false)
    + item(L('Lyrics · {mode}', { mode: L(LYR_MODES.find(([k]) => k === S.lyrMode)?.[1] || 'Off') }), 'lyrMenu', {}, false)
    + item(L('Idle display · {mode}', { mode: L(IDLE_MODES.find(([k]) => k === S.idleMode)?.[1] || 'Thin line') }), 'idleMenu', {}, false)
    + item(L('Glow · {name}', { name: L(GLOWS.find(([k]) => k === S.glow)?.[1] || 'Auto (album art)') }), 'glowMenu', {}, false)
    + item(L('Rain alerts · {state}', { state: S.rainAlerts ? L('Yes') : L('No') }), 'rainToggle', {}, false)
    + item(L('Language · {name}', { name: I18n.LANGS[I18n.lang] }), 'langMenu', {}, false) + `<div class="h"></div>` + item(L('Start at login'), 'login', {}, m.login) + item(L('Quit Nusa'), 'quit', {}, false);
  if (m.type === 'wx' && S.weather) body = `<div class="h">${esc(L(S.place.name))} · ${wxLabel(S.weather.code)} · ${L('feels {n}°', { n: Math.round(S.weather.feels) })}</div>`
    + S.weather.hours.filter((h) => h.time > Date.now() - 1800000).map((h) => `<button>${hhmm(new Date(h.time), S.place.tz)}  ${Math.round(h.temp)}°  ${L('rain {n}%', { n: h.rain })}</button>`).join('') + `<div class="h">${L('Data: Open-Meteo')}</div>`;
  return `<div class="menu" style="left:${m.x}px;top:${m.y}px">${body}</div>`;
}

/** Resultados de la búsqueda de localidad (se actualiza sin reconstruir el menú para no perder el cursor). */
function placeListHTML() {
  const r = S.placeRes;
  if (r === 'busy') return `<div class="h">${L('Searching…')}</div>`;
  if (r === 'error') return `<div class="h">${L('Search failed — check your connection')}</div>`;
  if (!r) return '';
  if (!r.length) return `<div class="h">${L('No places found')}</div>`;
  return r.map((x, i) => `<button data-act="placePick" data-i="${i}">${esc(x.name)}</button>`).join('');
}
let placeTimer = null, placeSeq = 0;
function searchPlaces(q) {
  clearTimeout(placeTimer);
  q = q.trim();
  const seq = ++placeSeq;
  const paint = () => {
    const el = $('#placeList');
    if (el) el.innerHTML = placeListHTML();
    const mn = $('.menu');
    if (mn && S.menu) { S.menu.h = mn.offsetHeight; render(); } // el panel crece para que los resultados no se corten
  };
  if (q.length < 2) { S.placeRes = null; return paint(); }
  S.placeRes = 'busy'; paint();
  placeTimer = setTimeout(async () => {
    try {
      const d = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&format=json&language=${I18n.lang === 'es' ? 'es' : 'en'}`)).json();
      if (seq !== placeSeq) return;
      S.placeRes = (d.results || []).filter((x) => x.timezone).map((x) => ({
        name: [x.name, x.admin1, x.country].filter((v, i, a) => v && a.indexOf(v) === i).join(', '), lat: x.latitude, lon: x.longitude, tz: x.timezone }));
    } catch { if (seq !== placeSeq) return; S.placeRes = 'error'; }
    paint();
  }, 350);
}

function openMenu(type, el, extra = {}) {
  const r = el.getBoundingClientRect(), box = $('#island').getBoundingClientRect();
  S.menu = { type, x: Math.min(r.left - box.left, box.width - 220), y: r.bottom - box.top + 4, ...extra };
  render(true);
  // Ukur tinggi dropdown yang beneran, terus panjangin panel segitu
  const el2 = $('.menu');
  if (el2) { S.menu.h = el2.offsetHeight; render(); }
  if (type === 'theme' || type === 'city') $('.menu .on')?.scrollIntoView({ block: 'center' });
  if (type === 'place') $('#placeQ')?.focus();
}

/* ================= cuaca ================= */

const wxIcon = (c, day) => c === 0 ? (day ? 'sun' : 'moonStar') : c <= 2 ? (day ? 'cloudSun' : 'cloud') : c === 3 ? 'cloud' : c === 45 || c === 48 ? 'fog'
  : c >= 95 ? 'storm' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : 'cloud';
const wxLabelEn = (c) => c === 0 ? 'Clear' : c === 1 ? 'Mostly clear' : c === 2 ? 'Partly cloudy' : c === 3 ? 'Cloudy' : c === 45 || c === 48 ? 'Fog'
  : c >= 51 && c <= 57 ? 'Drizzle' : [65, 66, 67, 82].includes(c) ? 'Heavy rain' : (c >= 61 && c <= 81) ? 'Rain' : c >= 95 ? 'Thunderstorm' : 'Cloudy';
const wxLabel = (c) => L(wxLabelEn(c));
const isRain = (c) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
let lastRain = 0;

async function loadWeather() {
  try {
    const p = S.place;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,weather_code,is_day&hourly=temperature_2m,precipitation_probability,weather_code&forecast_hours=8&timeformat=unixtime`;
    const d = await (await fetch(url)).json();
    const h = d.hourly;
    S.weather = { temp: d.current.temperature_2m, feels: d.current.apparent_temperature, code: d.current.weather_code, day: d.current.is_day === 1,
      hours: h.time.map((t, i) => ({ time: t * 1000, temp: h.temperature_2m[i], rain: h.precipitation_probability[i] ?? 0, code: h.weather_code[i] })) };
    const now = Date.now();
    const wet = S.weather.hours.find((x) => x.time > now - 1800000 && x.time < now + 7200000 && x.rain >= 60);
    if (S.rainAlerts && wet && now - lastRain > 3 * 3600000 && !isRain(S.weather.code) && S.focus?.phase !== 'focus') {
      lastRain = now;
      showFlash({ kind: 'rain', time: hhmm(new Date(wet.time), S.place.tz), chance: wet.rain }, 8);
    }
    render();
  } catch {}
}

/* ================= fokus & timer ================= */

const todayKey = () => 'focus-' + new Date().toISOString().slice(0, 10);
const focusToday = () => LS.get(todayKey(), 0);
let focusDone = null, timerDone = null;

function startFocus(minutes = 25, task = null) {
  clearTimeout(focusDone);
  S.flash = null;
  S.focus = { phase: 'focus', end: Date.now() + minutes * 60000, total: minutes * 60000, title: task?.title, taskId: task?.id };
  focusDone = setTimeout(finishFocus, minutes * 60000);
  render(true);
}
function startBreak(minutes = 5) {
  clearTimeout(focusDone);
  S.flash = null;
  S.focus = { phase: 'rest', end: Date.now() + minutes * 60000, total: minutes * 60000 };
  focusDone = setTimeout(finishFocus, minutes * 60000);
  render(true);
}
function finishFocus() {
  const f = S.focus;
  if (!f) return;
  S.focus = null;
  if (f.phase === 'focus') LS.set(todayKey(), focusToday() + 1);
  chime(f.phase === 'focus' ? [523, 659, 784] : [784, 659]);
  if (!pinnedNow()) S.expanded = false;
  showFlash({ kind: 'focusEnd', rest: f.phase === 'rest', title: f.title }, 60);
}
function startTimer(m) {
  clearTimeout(timerDone);
  S.timer = { end: Date.now() + m * 60000, total: m * 60000 };
  timerDone = setTimeout(() => { S.timer = null; chime([880, 660, 880]); render(true); if (!S.expanded) showFlash({ kind: 'done' }, 4); }, m * 60000);
  render(true);
}

/* ================= lirik ================= */
// Yang nyari liriknya proses utama (lyrics.js). Di sini: baris yang lagi dinyanyiin → notch & tab Music.

const LYR_MAX = 480;
const LYR_GAP = 6; // baris kosong di bawah ini (detik) = jeda napas, bukan bagian instrumental
const LYR_LEAD = 0.15; // muncul sedikit lebih awal, biar pas sama animasinya
const lyrKey = (m) => (m?.title ? `${m.title}\n${m.artist || ''}` : null);
/** Hasil buat lagu yang lagi diputar (bukan sisa lagu sebelumnya). */
const lyrNow = () => (S.lyrMode !== 'off' && S.lyrics && S.lyrics.key === lyrKey(S.media) ? S.lyrics : null);
/** Baris-baris yang jalan bareng lagu; null kalau nggak ada / posisi lagunya nggak ketauan. */
const lyrLines = () => { const l = lyrNow(); return l?.state === 'ok' && !S.media.noClock ? l.synced || null : null; };
const lyrApp = () => S.media?.app || S.media?.source || '';
const lyrShift = () => S.lyrOffset[lyrApp()] || 0;
const LYR_MODES = [['always', 'Always'], ['hover', 'On hover'], ['click', 'On click'], ['off', 'Off']];
/** Lirik boleh tampil di notch: lagunya lagi jalan dan nggak lagi sesi fokus. */
const lyricOn = () => !!(S.media?.playing && S.focus?.phase !== 'focus' && lyrLines());

let lyrIdx = -1, lyrFor = null, lyrTimer = null, lyrTouched = 0;

/** Cari baris sekarang, perbarui kalau ganti, terus tidur sampai baris berikutnya. */
function lyrTick() {
  clearTimeout(lyrTimer);
  const lines = lyrLines();
  if (lines !== lyrFor) { lyrFor = lines; lyrIdx = -1; }
  if (!lines) return;
  const pos = mediaPos() + lyrShift() + LYR_LEAD;
  let i = -1;
  while (i + 1 < lines.length && lines[i + 1].t <= pos) i++;
  // Laporan posisi dari app suka mundur dikit; jangan sampai barisnya bolak-balik
  if (i === lyrIdx - 1 && lines[lyrIdx].t - pos < 0.8) i = lyrIdx;
  if (i !== lyrIdx) { lyrIdx = i; render(); lyrPaint(true); }
  if (S.media.playing) {
    const next = lines[i + 1];
    lyrTimer = setTimeout(lyrTick, next ? Math.max(30, Math.min(1000, (next.t - pos) * 1000 + 15)) : 1000);
  }
}

/** Baris buat notch. Jeda pendek: baris tadi ditahan; jeda panjang: ♪. Sebelum baris pertama: judul lagu. */
function lyricLine() {
  const lines = lyrLines();
  if (!lines) return null;
  let i = Math.min(lyrIdx, lines.length - 1);
  if (i < 0) return { i: -1, text: [S.media.title, S.media.artist].filter(Boolean).join(' · '), len: 0 };
  const len = (lines[i + 1]?.t ?? lines[i].t + 8) - lines[i].t;
  if (!lines[i].text && len < LYR_GAP) while (i > 0 && !lines[i].text) i--;
  return { i, text: lines[i].text || '♪', len };
}

const measure = document.createElement('canvas').getContext('2d');
const lyricChrome = () => 6 + 16 + 8 + 8 + 16 + 11 + (S.timer ? 21 : 0); // sampul, jarak, equalizer, cincin timer
function lyricWidth() {
  measure.font = `600 12px ${getComputedStyle(document.body).fontFamily}`;
  return Math.ceil(measure.measureText(lyricLine()?.text || '').width) + 4;
}

function lyricHTML() {
  const l = lyricLine();
  if (!l) return '';
  // Baris kepanjangan: jalan pelan ke ujung selama barisnya dinyanyiin
  const over = lyricWidth() + lyricChrome() - LYR_MAX;
  const run = over > 0 ? ` class="run${/[֐-ࣿ]/.test(l.text) ? ' rtl' : ''}" style="--over:${-over}px;--dur:${Math.max(1, Math.min(6, (l.len || 6) - 1.2)).toFixed(1)}s"` : '';
  return `<span data-i="${l.i}" dir="auto"${run}>${esc(l.text)}</span>`;
}

/** Keterangan kecil di bawah pemutar kalau nggak ada kolom lirik. */
function lyricsNote() {
  const l = lyrNow();
  const text = !l ? '' : l.state === 'loading' ? L('Finding lyrics…') : l.state === 'none' ? L('No lyrics found') : l.state === 'error' ? L('Couldn’t load lyrics')
    : l.instrumental ? L('Instrumental') : '';
  return text ? `<small class="lyr-note">${text}</small>` : '';
}

/** Kolom lirik di tab Music; '' kalau nggak ada lirik. */
function lyricsHTML() {
  const l = lyrNow();
  if (l?.state !== 'ok' || !(l.synced || l.plain)) return '';
  const lines = lyrLines();
  const seek = lines && seekable(S.media);
  const shift = lyrShift();
  const rows = lines
    ? lines.map((x, i) => !x.text && (lines[i + 1]?.t ?? Infinity) - x.t < LYR_GAP ? `<p class="gap"></p>` : `<p dir="auto" data-i="${i}"${seek ? ` data-act="lyrSeek" data-t="${x.t}"` : ''}>${esc(x.text) || '♪'}</p>`).join('')
    : (l.plain || l.synced.map((x) => x.text).join('\n')).split('\n').map((x) => `<p dir="auto">${esc(x) || '&nbsp;'}</p>`).join('');
  const sync = lines ? `<button class="small-btn" data-act="lyrSync" data-d="-0.25" title="${L('Lyrics too early')}">−</button>
    <span class="mono lyr-off">${shift > 0 ? '+' : ''}${shift ? shift + 's' : L('In sync')}</span><button class="small-btn" data-act="lyrSync" data-d="0.25" title="${L('Lyrics too late')}">+</button>` : `<span class="lyr-off">${L('Not synced')}</span>`;
  return `<div class="vline"></div><div class="col lyrcol"><div class="lyr-head"><span class="label">${L('Lyrics')}</span><span class="sp"></span>${sync}</div>
    <div class="scroll lyr-list ${lines ? 'sync' : ''} ${seek ? 'seek' : ''}" id="lyr">${rows}</div></div>`;
}

/** Tandain baris yang lagi jalan & gulir ke situ (kecuali user baru aja gulir sendiri). */
function lyrPaint(smooth) {
  const list = $('#lyr');
  if (!list?.classList.contains('sync')) return;
  const now = list.children[lyricLine()?.i];
  for (const p of list.children) p.classList.toggle('on', p === now);
  if (Date.now() - lyrTouched < 4000) return;
  list.scrollTo({ top: now ? now.offsetTop - list.clientHeight / 2 + now.offsetHeight / 2 : 0, behavior: smooth ? 'smooth' : 'instant' });
}
document.addEventListener('wheel', (e) => { if (e.target.closest('#lyr')) lyrTouched = Date.now(); }, { passive: true });

/** Kolom lirik berubah; daftar & kolom cari Senandung jangan ikut dibangun ulang. */
function lyrRefresh() {
  if (!S.expanded || S.tab !== 'music') return;
  const col = $('#lyrCol');
  if (col) { col.innerHTML = lyricsHTML(); lyrPaint(false); } else refreshBody();
}

nusa.on('lyrics', (l) => {
  S.lyrics = l;
  lyrTick();
  render();
  lyrRefresh();
});

/* ================= bagian yang diperbarui tiap detik ================= */

const LIVE = {
  timerLeft: () => S.timer ? clock((S.timer.end - Date.now()) / 1000 + 0.999) : '',
  focusLeft: () => S.focus ? clock((S.focus.end - Date.now()) / 1000 + 0.999) : '',
  focusRing: () => ringSVG('focus'),
  idle: () => idleHTML(),
  mbar: () => { const m = S.media; if (!m?.duration) return ''; return `<i style="width:${Math.min(100, (S.scrub ?? mediaPos()) / m.duration * 100)}%"></i>`; },
  mtime: () => { const m = S.media; if (!m?.duration) return ''; return `<span>${clock(Math.min(S.scrub ?? mediaPos(), m.duration))}</span><span>${clock(m.duration)}</span>`; },
  volLevel: () => S.audio ? `<i style="width:${(S.audio.muted ? 0 : S.audio.vol) * 100}%"></i>` : '',
  volFlash: volFlashHTML, lyric: lyricHTML,
  homeLyric: () => { const l = lyrLines() && lyrIdx >= 0 ? lyricLine() : null; return l ? `<span data-i="${l.i}" dir="auto">${esc(l.text)}</span>` : ''; },
  agenda: agendaHTML, wxCard: wxCardHTML,
};

const mediaPos = () => { const m = S.media; return (m?.position || 0) + (m?.playing ? (Date.now() - m.at) / 1000 : 0); };

function live() {
  for (const el of document.querySelectorAll('[data-live]')) {
    const html = LIVE[el.dataset.live]?.() ?? '';
    if (el._last !== html) { el._last = html; el.innerHTML = html; }
  }
}

/** Notch vacío: alterna clima y hora cada 5 segundos. */
let idleStep = -1;
function idleHTML() {
  const items = [...(S.weather ? ['wx'] : []), 'clock'];
  const step = Math.floor(Date.now() / 5000);
  const k = items[step % items.length];
  const anim = step !== idleStep ? ' style="animation:morphIn .4s var(--soft) both;display:inline-flex;gap:5px;align-items:center"' : ' style="display:inline-flex;gap:5px;align-items:center"';
  idleStep = step;
  if (k === 'wx') return `<span${anim}>${IC[wxIcon(S.weather.code, S.weather.day)]}<span class="mono">${Math.round(S.weather.temp)}°</span></span>`;
  return `<span${anim}><span style="color:var(--dim)">${IC.clock}</span><span class="mono">${hhmm(new Date())}</span></span>`;
}

/* ================= kejadian ================= */

let closeTimer = null;
// Minggir buat toolbar lain di tengah atas (Windows): memudar & tembus klik, pop-up penting tetap muncul
nusa.on('yield', (on) => {
  S.yielded = on;
  if (on) { S.hover = false; if (!pinnedNow()) S.expanded = false; }
  $('#island').classList.toggle('yield', on && !S.flash);
  render();
});

nusa.on('hover', (over) => {
  S.hover = over;
  clearTimeout(closeTimer);
  if (!over && S.expanded && !pinnedNow() && !S.menu) closeTimer = setTimeout(() => { S.expanded = false; render(); }, 250);
  render();
});

nusa.on('open-panel', () => { S.expanded = true; nusa.focus(); render(true); });
// Impor tema dari klik-kanan notch / menu tray (dialognya jalan di proses utama)
window.addEventListener('blur', () => { if (S.expanded && !pinnedNow() && !S.menu) { S.expanded = false; render(); } });

nusa.on('media', (st) => {
  const before = S.media;
  S.media = st;
  if (st?.art && st.art !== before?.art) computeTint(st.art);
  if (!st?.art) S.tint = null;
  const newTrack = before?.title && st?.title && st.title !== before.title && st.playing;
  // Posisi lagu jalan sendiri lewat live() tiap detik. Bangun ulang isi cuma kalau lagu/statusnya beneran berubah;
  // kalau tiap laporan dibangun ulang, animasi masuknya keulang terus dan panel kelihatan geter & kedip.
  const changed = mediaSig(before) !== mediaSig(st);
  lyrTick();
  if (newTrack && !S.expanded && S.focus?.phase !== 'focus') showFlash({ kind: 'track' }, 2.6);
  else if (lastKey === 'x:music') {
    if (!S.music.online && changed) refreshBody();
    render();
  }
  else render(changed && (lastKey === 'music' || lastKey === 'lyric' || lastKey === 'x:home'));
});

const mediaSig = (x) => JSON.stringify(x && [x.title, x.artist, x.album, x.art, x.hiArt, x.icon, x.app, x.playing, x.canSeek, x.noTimeline, Math.round(x.duration || 0)]);

nusa.on('clip', (t) => {
  if (typeof t !== 'string' || !t.trim() || S.clips[0] === t) return;
  S.clips = [t, ...S.clips.filter((c) => c !== t)].slice(0, 20);
  if (S.expanded && S.tab === 'clips') render(true);
});

/* ---------- volume sistem & perangkat audio ---------- */

let volDragging = false;
nusa.on('audio', (a) => {
  const before = S.audio;
  if (volDragging && a) a = { ...a, vol: S.audio?.vol ?? a.vol }; // jangan loncat-loncat pas lagi digeser
  S.audio = a;
  if (!a) return render(lastKey.startsWith('x:'));
  const changed = before && before.id === a.id && (Math.abs(before.vol - a.vol) > 0.004 || before.muted !== a.muted);
  if (changed && !S.expanded && !['task', 'focusEnd', 'device'].includes(S.flash?.kind)) showFlash({ kind: 'volume', level: a.vol, muted: a.muted }, 1.6);
  if (S.expanded && (!before || before.muted !== a.muted || before.id !== a.id)) render(true);
  else live();
});

nusa.on('device', (d) => {
  if (S.expanded) return;
  showFlash({ kind: 'device', name: d.name.replace(/^.*\((.*)\)\s*$/, '$1') || d.name, detail: d.detail }, 4);
});

/* ---------- geser: posisi lagu & volume ---------- */

function dragOn(el, onMove, onEnd) {
  const at = (e) => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  const move = (e) => onMove(at(e));
  const up = (e) => { try { el.releasePointerCapture(e.pointerId); } catch {} el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.classList.remove('drag'); onEnd?.(at(e)); };
  return (e) => { try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('drag'); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); move(e); };
}

document.addEventListener('pointerdown', (e) => {
  const bar = e.target.closest('.bar.seek');
  if (bar && seekable(S.media)) {
    const dur = S.media.duration;
    dragOn(bar, (f) => { S.scrub = f * dur; live(); }, (f) => { nusa.media(`seek ${(f * dur).toFixed(2)}`); S.media = { ...S.media, position: f * dur, at: Date.now() }; S.scrub = null; live(); lyrTick(); })(e);
    return;
  }
  const vt = e.target.closest('#volTrack');
  if (vt && S.audio) {
    volDragging = true;
    let last = 0;
    const set = (f) => {
      S.audio = { ...S.audio, vol: f, muted: f === 0 ? S.audio.muted : false }; live();
      if (Date.now() - last > 40) { last = Date.now(); nusa.volume(f); }
    };
    dragOn(vt, set, (f) => { nusa.volume(f); setTimeout(() => { volDragging = false; }, 400); })(e);
  }
});

/* ---------- usap dua jari di notch: kiri = lagu berikutnya, kanan = sebelumnya ---------- */

const swipe = { total: 0, fired: false, idle: null };
document.addEventListener('wheel', (e) => {
  if (S.expanded || !S.media?.title || !e.target.closest('#island')) return;
  clearTimeout(swipe.idle);
  swipe.idle = setTimeout(() => { swipe.total = 0; swipe.fired = false; }, 220); // jeda = usapan selesai
  if (swipe.fired || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
  swipe.total += e.deltaX;
  if (Math.abs(swipe.total) < 45) return;
  swipe.fired = true;
  const next = swipe.total > 0;
  nusa.media(next ? 'next' : 'prev');
  const island = $('#island');
  island.style.translate = `calc(-50% + ${next ? -7 : 7}px) 0`;
  setTimeout(() => { island.style.translate = ''; }, 140);
}, { passive: true });

/* ---------- klik kanan notch: Open at login / Quit ---------- */

document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('input, textarea')) return;
  e.preventDefault();
  if (e.target.closest('#island')) nusa.contextMenu();
});

/* ---------- seret file ke notch → langsung buka Rak ---------- */

const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
document.addEventListener('dragover', (e) => { e.preventDefault(); if (hasFiles(e)) e.dataTransfer.dropEffect = 'copy'; });
document.addEventListener('dragenter', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  if (!S.expanded || S.tab !== 'tray' || !S.dropping) { S.expanded = true; S.tab = 'tray'; S.dropping = true; render(true); }
});
document.addEventListener('dragleave', (e) => {
  if (e.relatedTarget && document.documentElement.contains(e.relatedTarget)) return;
  if (S.dropping) { S.dropping = false; if (S.expanded) render(true); }
});
document.addEventListener('drop', async (e) => {
  e.preventDefault();
  S.dropping = false;
  const paths = [...(e.dataTransfer?.files || [])].map((f) => nusa.filePath(f)).filter(Boolean);
  // File .json = tema: impor & langsung pakai. Sisanya masuk Rak.
  for (const p of paths) await addToShelf(p);
  if (S.expanded) render(true);
});
document.addEventListener('dragstart', (e) => {
  const it = e.target.closest?.('.sitem');
  if (!it) return;
  e.preventDefault();
  nusa.fileDrag(S.shelf[+it.dataset.i]);
});

/* ---------- cermin kamera ---------- */

async function toggleMirror() {
  if (S.mirror?.stream) return stopMirror(true);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
    S.mirror = { stream };
  } catch { S.mirror = { denied: true }; }
  render(true);
}
function stopMirror(rerender) {
  S.mirror?.stream?.getTracks().forEach((t) => t.stop());
  S.mirror = null;
  if (rerender) render(true);
}

/** Warna paling hidup dari sampul (sampul dari server lain bisa nolak dibaca, ya udah tanpa warna). */
function computeTint(src) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 24;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, 24, 24);
      const px = g.getImageData(0, 0, 24, 24).data;
      let best = null;
      for (let i = 0; i < px.length; i += 4) {
        const [r, gr, b] = [px[i] / 255, px[i + 1] / 255, px[i + 2] / 255];
        const mx = Math.max(r, gr, b), mn = Math.min(r, gr, b), sat = mx ? (mx - mn) / mx : 0;
        if (sat * mx > (best?.score ?? 0.12)) best = { score: sat * mx, r, g: gr, b, mx };
      }
      if (!best) { S.tint = null; return render(); }
      const k = Math.max(1, 0.88 / best.mx);
      S.tint = '#' + [best.r, best.g, best.b].map((v) => Math.round(Math.min(1, v * k) * 255).toString(16).padStart(2, '0')).join('');
    } catch { S.tint = null; }
    render(true);
  };
  img.src = src;
}

document.addEventListener('input', (e) => {
  if (e.target.id === 'noteTitle' || e.target.id === 'noteBody') {
    const n = curNote();
    if (!n) return;
    n[e.target.id === 'noteTitle' ? 'title' : 'body'] = e.target.value;
    n.updated = Date.now();
    saveNotesSoon();
    const meta = $('#noteMeta'); if (meta) meta.innerHTML = noteMetaHTML();
    const list = $('#noteList'); if (list) list.innerHTML = noteListHTML();
  }
  if (e.target.id === 'qkIn') { qkSet(e.target.value); qkPaint(); if (!S.qk.text) render(true); else if (!$('[data-act=qkClear]')) render(true); }
  if (e.target.id === 'placeQ') { S.placeQ = e.target.value; searchPlaces(S.placeQ); }
  if (e.target.id === 'noteQ') { S.noteQuery = e.target.value; const list = $('#noteList'); if (list) list.innerHTML = noteListHTML(); }
  if (e.target.id === 'musicQ') { S.music.query = e.target.value; musicSearch(); }
  if (e.target.id === 'taskIn') {
    S.taskText = e.target.value;
    const due = S.taskPick?.[1] ?? TaskParser.parse(S.taskText).due;
    $('#taskPreview').innerHTML = S.taskText && due ? `<span class="chip on">${IC.bell}${dueText(new Date(due))}</span>` : '';
  }
});
document.addEventListener('mousedown', (e) => { if (e.target.dataset?.keep != null || e.target.id === 'noteQ' || e.target.id === 'placeQ') nusa.focus(); });
// El autoguardado espera 400 ms: se vacía al perder el foco o cerrar
window.addEventListener('blur', () => { if (noteSaveTimer) saveNotes(); });
window.addEventListener('pagehide', () => { if (noteSaveTimer) saveNotes(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'taskIn') addTask();
  if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'qkIn') { e.preventDefault(); qkEnter(); }
  if (e.key === 'Escape' && e.target.id === 'qkIn') S.qkHold = false;
  if (e.key === 'Enter' && e.target.id === 'noteTitle') { e.preventDefault(); $('#noteBody')?.focus(); }
  // Escribiendo en Notas, Esc solo suelta el cursor: no cierra el panel de golpe
  if (e.key === 'Escape' && e.target.dataset?.keep != null) return e.target.blur();
  if (e.key === 'Escape') { if (S.menu) { S.menu = null; render(true); } else if (S.expanded) { S.expanded = false; render(); } }
});

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (S.menu && !e.target.closest('.menu')) { S.menu = null; if (!el || el.dataset.act.endsWith('Menu')) return render(true); }
  if (!el) {
    // Klik notch kecil: buka panel
    if (!S.expanded && e.target.closest('#island')) {
      if (S.flash?.kind === 'task') { S.flash = null; S.tab = 'tasks'; }
      S.expanded = true; nusa.focus(); render(true);
    }
    return;
  }
  const d = el.dataset;
  const task = () => S.tasks.find((t) => t.id === d.id);
  const A = {
    tab: () => { S.qkHold = false; if (noteSaveTimer) saveNotes(); if (d.tab === 'notes' && S.tab !== 'notes') S.notesFree = false; S.tab = d.tab; LS.set('tab', S.tab); S.menu = null; render(true); },
    pin: () => { if (pinnedNow()) { S.pinned = false; S.notesFree = true; } else S.pinned = true; render(true); },
    gear: async () => openMenu('gear', el, { login: await nusa.loginItem() }),
    login: async () => { await nusa.loginItem(!S.menu?.login); S.menu = null; render(true); },
    quit: () => window.close(),
    lyrMenu: () => openMenu('lyrics', el),
    lyrMode: () => {
      const was = S.lyrMode;
      S.lyrMode = d.m; LS.set('lyricsMode', d.m); S.menu = null;
      if ((was === 'off') !== (d.m === 'off')) nusa.lyrics(d.m !== 'off');
      lyrTick(); render(true);
    },
    lyrSeek: () => {
      const t = Math.max(0, +d.t - lyrShift());
      nusa.media(`seek ${t.toFixed(2)}`);
      S.media = { ...S.media, position: t, at: Date.now() };
      lyrTouched = 0; live(); lyrTick();
    },
    lyrSync: () => {
      const v = Math.max(-10, Math.min(10, lyrShift() + +d.d));
      S.lyrOffset = { ...S.lyrOffset, [lyrApp()]: v };
      LS.set('lyrOffset', S.lyrOffset);
      const o = $('.lyr-off'); if (o) o.textContent = v ? `${v > 0 ? '+' : ''}${v}s` : L('In sync');
      lyrTick();
    },
    themeMenu: () => openMenu('theme', el),
    langMenu: () => openMenu('lang', el),
    lang: () => { I18n.set(d.l); nusa.setLang(I18n.lang); S.menu = null; S.taskPick = null; render(true); },
    theme: () => { S.theme = d.id; LS.set('theme', d.id); applyTheme(); S.menu = null; render(true); },
    timer: () => startTimer(+d.m), timerStop: () => { clearTimeout(timerDone); S.timer = null; render(true); },
    wxMenu: () => openMenu('wx', el),
    mprev: () => nusa.media('prev'), mnext: () => nusa.media('next'), mtoggle: () => nusa.media('toggle'),
    openSource: () => { const m = S.media; if (m) nusa.openSource({ pid: m.pid, path: m.path, source: m.source }); },
    muteToggle: () => { if (S.audio) { nusa.mute(!S.audio.muted); S.audio = { ...S.audio, muted: !S.audio.muted }; render(true); } },
    calDay: () => { S.calSel = +d.t; render(true); },
    calSettings: () => nusa.calendarSettings(),
    mirror: () => toggleMirror(),
    fileOpen: () => nusa.fileOpen(S.shelf[+d.i]),
    fileRemove: () => { e.stopPropagation(); removeFromShelf(S.shelf[+d.i]); },
    fileShow: () => nusa.fileShow(S.shelf[S.shelf.length - 1]),
    trayClear: () => { S.shelf = []; LS.set('shelf', []); render(true); },
    mjump: () => { const s = S.music.queue[+d.k]; if (s) nusa.senandung('POST', '/api/remote/cmd', { cmd: 'jump', index: s.i }); },
    mplay: () => { const s = S.music.results[+d.k]; if (s) nusa.senandung('POST', '/api/remote/cmd', { cmd: 'play', item: s }); },
    mqueue: () => { e.stopPropagation(); const s = S.music.results[+d.k]; if (s) nusa.senandung('POST', '/api/remote/cmd', { cmd: 'queue', item: s }); },
    pick: () => { S.taskPick = S.taskPick?.[0] === d.l ? null : [d.l, +d.t]; render(true); $('#taskIn')?.focus(); },
    taskToggle: () => { const t = task(); if (t) { t.done = !t.done; t.doneAt = t.done ? Date.now() : null; saveTasks(); refreshBody(); } },
    taskDel: () => { S.tasks = S.tasks.filter((t) => t.id !== d.id); saveTasks(); refreshBody(); },
    taskDone: () => { const t = task(); if (t) { t.done = true; t.doneAt = Date.now(); saveTasks(); } S.flash = null; render(); },
    taskSnooze: () => { const t = task(); if (t) { t.due = Date.now() + 600000; t.notified = false; saveTasks(); } S.flash = null; render(); },
    focus: () => startFocus(), break: () => startBreak(), focusStop: () => { clearTimeout(focusDone); S.focus = null; render(true); },
    focusTask: () => startFocus(25, task()),
    dismiss: () => { S.flash = null; render(); },
    cityMenu: () => openMenu('city', el),
    placeOpen: () => { S.placeQ = ''; S.placeRes = null; openMenu('place', $('.place-btn') || el); },
    placePick: () => {
      const x = S.placeRes?.[+d.i];
      if (!x) return;
      LS.set('customPlace', { name: x.name, lat: x.lat, lon: x.lon, tz: x.tz });
      S.autoPlace = false; LS.set('city', 'custom'); S.menu = null; S.placeRes = null;
      setPlace(Place.place(x));
    },
    cityCustom: () => { const c = LS.get('customPlace', null); if (!c) return; S.autoPlace = false; LS.set('city', 'custom'); S.menu = null; setPlace(Place.place(c)); },
    qkLangMenu: () => openMenu('qkLang', el, { which: d.w }),
    qkLang: () => {
      const q = S.qk, other = d.w === 'from' ? 'to' : 'from';
      if (q[other] === d.l) q[other] = q[d.w]; // elegir el mismo idioma en ambos lados = intercambiar
      q[d.w] = d.l; q.tr = null; LS.set('qkFrom', q.from); LS.set('qkTo', q.to); S.menu = null; render(true);
    },
    qkSwap: () => {
      const q = S.qk;
      [q.from, q.to] = [q.to, q.from]; LS.set('qkFrom', q.from); LS.set('qkTo', q.to);
      // Si ya había traducción, el resultado pasa a ser el texto de entrada (ida y vuelta)
      if (q.tr?.text) { qkSet(q.tr.text); }
      q.tr = null; render(true);
    },
    qkTranslate: () => qkTranslate(),
    qkCopy: () => { nusa.copy(d.v); S.qk.copied = d.k; qkPaint(); setTimeout(() => { S.qk.copied = null; if (S.tab === 'quick') qkPaint(); }, 1200); },
    qkTry: () => { qkSet(d.q); render(true); $('#qkIn')?.focus(); },
    qkHist: () => { const h = S.qk.hist[+d.i]; if (h) { qkSet(h.q); render(true); } },
    qkClear: () => { qkSet(''); render(true); $('#qkIn')?.focus(); },
    qkMic: async () => {
      // El dictado de Windows escribe en el campo enfocado; el panel queda fijo mientras tanto
      S.qk.mic = true; S.qkHold = true; render(true);
      $('#qkIn')?.focus();
      const ok = await nusa.dictate?.().catch(() => false);
      $('#qkIn')?.focus();
      setTimeout(() => { S.qk.mic = false; if (S.tab === 'quick') render(true); }, ok ? 8000 : 6000);
    },
    idleMenu: () => openMenu('idle', el), glowMenu: () => openMenu('glow', el),
    idleSet: () => { S.idleMode = d.m; LS.set('idleMode', d.m); S.menu = null; render(true); },
    glowSet: () => { S.glow = d.g; LS.set('glow', d.g); S.menu = null; render(true); },
    rainToggle: () => { S.rainAlerts = !S.rainAlerts; LS.set('rainAlerts', S.rainAlerts); S.menu = null; render(true); },
    city: () => { S.autoPlace = false; LS.set('city', d.c); S.menu = null; setPlace(Place.city(d.c)); },
    cityAuto: () => { S.autoPlace = true; LS.set('city', 'auto'); S.menu = null; render(true); locateUser(); },
    noteNew: () => {
      const n = Notes.make();
      S.notes.push(n); S.noteSel = n.id; S.noteQuery = ''; S.noteAsk = null; LS.set('noteSel', n.id);
      saveNotes(); render(true); $('#noteTitle')?.focus();
    },
    noteOpen: () => { if (noteSaveTimer) saveNotes(); S.noteSel = d.id; S.noteAsk = null; LS.set('noteSel', d.id); render(true); },
    noteCopy: () => {
      const n = curNote();
      if (!n) return;
      nusa.copy([n.title.trim(), n.body].filter(Boolean).join('\n\n'));
      S.noteCopied = true; render(true);
      setTimeout(() => { S.noteCopied = false; if (S.expanded && S.tab === 'notes') render(true); }, 1200);
    },
    noteDel: () => {
      const n = curNote();
      if (!n) return;
      // Dos toques para borrar: el primero pide confirmar (se cancela solo a los 3 segundos)
      if (S.noteAsk !== n.id) {
        S.noteAsk = n.id; render(true);
        clearTimeout(noteAskTimer); noteAskTimer = setTimeout(() => { S.noteAsk = null; if (S.expanded && S.tab === 'notes') render(true); }, 3000);
        return;
      }
      S.notes = S.notes.filter((x) => x.id !== n.id); S.noteAsk = null;
      S.noteSel = Notes.sort(S.notes)[0]?.id ?? null; LS.set('noteSel', S.noteSel);
      saveNotes(); render(true);
    },
    copy: () => { nusa.copy(S.clips[+d.i]); S.copied = +d.i; render(true); setTimeout(() => { S.copied = null; render(true); }, 1200); },
  };
  A[d.act]?.();
});

/* ================= mulai ================= */

navigator.getBattery?.().then((b) => {
  // PC tanpa baterai: Chromium ngelapor "100%, lagi dicas" terus; ikon baterai nggak usah ditampilin
  if (b.level === 1 && b.charging && b.chargingTime === 0 && b.dischargingTime === Infinity) return;
  let warned = false;
  const read = () => {
    S.battery = { level: Math.round(b.level * 100), charging: b.charging, toFull: isFinite(b.chargingTime) ? Math.round(b.chargingTime / 60) : null };
    // Baterai lemah: sekali aja tiap turun ke 20%
    if (b.charging || S.battery.level > 20) warned = false;
    else if (!warned) { warned = true; if (!S.expanded) showFlash({ kind: 'low', percent: S.battery.level }, 4); }
  };
  read();
  b.addEventListener('chargingchange', () => {
    read();
    if (S.expanded) return render(true);
    showFlash(b.charging ? { kind: 'charging', percent: S.battery.level } : { kind: 'unplug', percent: S.battery.level }, b.charging ? 3.5 : 2.4);
  });
  b.addEventListener('levelchange', () => { read(); render(); });
  b.addEventListener('chargingtimechange', read);
});
applyTheme();
nusa.setLang(I18n.lang);
loadShelf();
loadCalendar();
setInterval(loadCalendar, 5 * 60000);

setInterval(live, 1000);
setTimeout(() => { checkTasks(); setInterval(checkTasks, 10000); }, 3000);
setInterval(loadWeather, 15 * 60000);
loadWeather();
// Laptop dibawa pindah kota: dicek ulang tiap 30 menit
locateUser();
setInterval(locateUser, 30 * 60000);
render(true);
nusa.lyrics(S.lyrMode !== 'off');

// Pengait buat tes otomatis (dipakai mode potret pas development)
window.__nusa = { S, I18n, render, showFlash, startFocus, startTimer, applyTheme, BUILTIN_THEMES, lyrTick, lyricLine };
