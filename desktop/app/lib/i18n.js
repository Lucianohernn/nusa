// Idiomas de la interfaz: inglés (el texto original del código) y español.
// Las claves son el texto en inglés tal como aparece en app.js: L('Settings') → 'Ajustes' en español.
// Lo que no esté en el diccionario se muestra en inglés. Los marcadores {nombre} se reemplazan con los valores dados.
(function (root) {
  const ES = {
    // Pestañas
    'Home': 'Inicio', 'Music': 'Música', 'Tasks': 'Tareas', 'Notes': 'Notas', 'Quick': 'Rápido', 'Tray': 'Bandeja', 'Clips': 'Copiados',

    // Notas
    'Title': 'Título', 'Paste or write here…': 'Pega o escribe aquí…', 'Search notes…': 'Buscar notas…',
    'New note': 'Nueva nota', 'No notes yet': 'Aún no hay notas', 'Create one to paste the text you are studying.': 'Crea una para pegar el texto que estás estudiando.',
    'No notes match.': 'Ninguna nota coincide.', 'Untitled note': 'Nota sin título',
    '{n} words': '{n} palabras', '{n} characters': '{n} caracteres',
    'Could not save — storage is full': 'No se pudo guardar: no hay espacio',
    'Copy': 'Copiar', 'Copied': 'Copiado', 'Delete': 'Eliminar', 'Click again to delete': 'Toca otra vez para eliminar',

    // Ajustes de la isla, brillo y búsqueda de localidad
    'Idle display': 'Isla en reposo', 'Idle display · {mode}': 'Isla en reposo · {mode}',
    'Thin line': 'Línea fina', 'Clock always visible': 'Reloj siempre visible', 'Hidden': 'Oculta',
    'Glow': 'Brillo', 'Glow · {name}': 'Brillo · {name}', 'Auto (album art)': 'Auto (portada)',
    'Violet': 'Violeta', 'Blue': 'Azul', 'Green': 'Verde', 'Pink': 'Rosa', 'Orange': 'Naranja',
    'Rain alerts · {state}': 'Aviso de lluvia · {state}', 'Yes': 'Sí', 'No': 'No',
    'Search another place…': 'Buscar otra localidad…', 'Type your town or city…': 'Escribe tu localidad…',
    'Searching…': 'Buscando…', 'No places found': 'No se encontró ninguna localidad', 'Search failed — check your connection': 'No se pudo buscar: revisa tu conexión',

    // Rápido
    'Spanish': 'Español', 'English': 'Inglés', 'Portuguese': 'Portugués', 'French': 'Francés', 'Italian': 'Italiano', 'German': 'Alemán',
    'Recent': 'Recientes', 'Enter saves it to Recent': 'Enter lo guarda en Recientes', 'Anything else you type gets translated.': 'Cualquier otro texto que escribas se traduce.',
    'Translating…': 'Traduciendo…', 'Press Enter to translate': 'Presiona Enter para traducir', 'Translate': 'Traducir', 'Swap languages': 'Intercambiar idiomas',
    'Daily free translation limit reached — try again tomorrow': 'Se alcanzó el límite gratuito de traducción de hoy: prueba mañana',
    'No connection — check your internet': 'Sin conexión: revisa tu internet', 'The translation service did not answer — try again': 'El servicio de traducción no respondió: prueba de nuevo',
    'Nothing to translate': 'No hay nada para traducir', 'Error': 'Error', 'Clear': 'Borrar',
    'A sum (12*3+5), a conversion (10 km a millas) or text to translate…': 'Una cuenta (12*3+5), una conversión (10 km a millas) o un texto para traducir…',
    'Dictate with your voice (Windows: Win+H)': 'Dictar con la voz (Windows: Win+H)',
    'Speak now — Windows voice typing writes into the box. If nothing opens, press Win+H.': 'Habla ahora: el dictado de Windows escribe en el cuadro. Si no se abre, presiona Win+H.',

    // Avisos emergentes




    'Reminder · {time}': 'Recordatorio · {time}',
    'Snooze 10 minutes': 'Posponer 10 minutos',
    'Mark as done': 'Marcar como hecha',
    'Rain likely around {time}': 'Probable lluvia hacia las {time}',
    '{chance}% chance · bring an umbrella': '{chance}% de probabilidad · lleva paraguas',
    'Break’s over': 'Fin del descanso',
    'Focus session done': 'Enfoque terminado',
    'Ready for another round?': '¿Listo para otra ronda?',
    '{n} today': '{n} hoy',
    'Focus': 'Enfoque',
    'Break': 'Descanso',
    'Charging': 'Cargando',
    '{h} hr {m} min until full': '{h} h {m} min para completar',
    '{m} min until full': '{m} min para completar',
    'Connected to power': 'Conectado a la corriente',
    'Connected': 'Conectado',
    'Low battery': 'Batería baja',
    'Charger removed': 'Cargador desconectado',
    'Time’s up': 'Se acabó el tiempo',
    'Muted': 'Silenciado',

    // Barra superior
    'Stop': 'Detener',
    'feels {n}°': 'sensación {n}°',
    'charging': 'cargando',
    'Unmute': 'Activar sonido',
    'Mute': 'Silenciar',
    'Unpin panel': 'Soltar panel',
    'Keep panel open': 'Mantener panel abierto',
    'Settings': 'Ajustes',

    // Inicio y reproductor
    'Open {app}': 'Abrir {app}',
    'app': 'aplicación',
    'Previous': 'Anterior',
    'Play/Pause': 'Reproducir/Pausar',
    'Next': 'Siguiente',
    'Nothing playing': 'Nada en reproducción',
    'Close mirror': 'Cerrar espejo',
    'Camera blocked — allow it in Windows Settings › Privacy › Camera': 'Cámara bloqueada: permítela en Configuración de Windows › Privacidad › Cámara',
    'Mirror (camera)': 'Espejo (cámara)',
    'Playing': 'Reproduciendo',
    'Paused': 'En pausa',
    'Play something in Spotify, YouTube, or any music app — it’ll show up here.': 'Reproduce algo en Spotify, YouTube o cualquier app de música: aparecerá aquí.',
    'Search songs, artists…': 'Buscar canciones, artistas…',
    'Searching…': 'Buscando…',
    'Results': 'Resultados',
    'Up next': 'A continuación',
    'No songs found.': 'No se encontraron canciones.',
    'Nothing queued in Senandung yet.': 'Aún no hay nada en la cola de Senandung.',
    'Play next': 'Reproducir a continuación',

    // Calendario y clima
    'Untitled': 'Sin título',
    'All day': 'Todo el día',
    'Overdue': 'Vencida',
    'Allow calendar access in Settings': 'Permite el acceso al calendario en Ajustes',
    'No more events today': 'No hay más eventos hoy',
    'No events': 'Sin eventos',
    '{time} · in {mins}': '{time} · en {mins}',
    '{h} hr {m} min': '{h} h {m} min',
    '{m} min': '{m} min',
    'Loading weather…': 'Cargando el clima…',
    'Clear': 'Despejado',
    'Mostly clear': 'Mayormente despejado',
    'Partly cloudy': 'Parcialmente nublado',
    'Cloudy': 'Nublado',
    'Fog': 'Niebla',
    'Drizzle': 'Llovizna',
    'Heavy rain': 'Lluvia fuerte',
    'Rain': 'Lluvia',
    'Thunderstorm': 'Tormenta',
    'rain {n}%': 'lluvia {n}%',
    'Data: Open-Meteo': 'Datos: Open-Meteo',

    // Tareas
    'Today {time}': 'Hoy {time}',
    'Tomorrow {time}': 'Mañana {time}',
    'Yesterday {time}': 'Ayer {time}',
    'In 30 min': 'En 30 min',
    'In 1 hour': 'En 1 hora',
    'Tonight 20:00': 'Esta noche 20:00',
    'Tomorrow 09:00': 'Mañana 09:00',
    '{n} to do': '{n} por hacer',
    '{n} overdue': '{n} vencidas',
    'Add a task… “Rapat QC besok jam 9”': 'Añade una tarea… “Reunión mañana a las 9”',
    'Stop focus': 'Detener enfoque',
    'Skip break': 'Saltar descanso',
    'Focus 25m': 'Enfoque 25m',
    'Nothing to do': 'Nada por hacer',
    'Type a task with a time, like “Rapat QC besok jam 9” or “Call Budi in 30 min”.': 'Escribe una tarea con una hora, por ejemplo “Reunión mañana a las 9” o “Llamar a Juan en 30 min”.',
    'Overdue · ': 'Vencida · ',
    'Focus on this for 25 minutes': 'Concentrarse en esto durante 25 minutos',
    'Delete': 'Eliminar',

    // Oración
    'Today': 'Hoy',
    'Current location': 'Ubicación actual',
    'Chosen city': 'Ciudad elegida',
    'Locating…': 'Ubicando…',




    'left': 'restante',



    // Corán




    'Listen': 'Escuchar',




    // Copiados y bandeja
    'Text you copy will appear here': 'El texto que copies aparecerá aquí',
    'Copied': 'Copiado',
    '{n} characters': '{n} caracteres',
    'Click to open · drag out to use': 'Clic para abrir · arrastra para usar',
    'Remove from Tray': 'Quitar de la bandeja',
    'Show the last file in its folder': 'Mostrar el último archivo en su carpeta',
    'Show': 'Mostrar',
    'Clear|tray': 'Vaciar',
    'Remove everything from Tray': 'Quitar todo de la bandeja',
    'Drop files here to keep them for later': 'Suelta archivos aquí para guardarlos para después',

    // Menús
    'Current location · locating…': 'Ubicación actual · ubicando…',
    'Current location · {name}': 'Ubicación actual · {name}',
    'Cities': 'Ciudades',




    'Show lyrics in the notch': 'Mostrar la letra en el notch',
    'Always': 'Siempre',
    'On hover': 'Al pasar el cursor',
    'On click': 'Al hacer clic',
    'Off': 'Desactivada',
    'Theme · {name}': 'Tema · {name}',
    'Lyrics · {mode}': 'Letra · {mode}',
    'Language · {name}': 'Idioma · {name}',
    'Start at login': 'Iniciar con el sistema',
    'Quit Nusa': 'Salir de Nusa',
    'Classic': 'Clásico',
    'Midnight': 'Medianoche',
    'Sunset': 'Atardecer',
    'Forest': 'Bosque',
    'Ocean': 'Océano',

    // Letras de canciones
    'Lyrics': 'Letra',
    'Finding lyrics…': 'Buscando la letra…',
    'No lyrics found': 'No se encontró la letra',
    'Couldn’t load lyrics': 'No se pudo cargar la letra',
    'Instrumental': 'Instrumental',
    'Lyrics too early': 'La letra va adelantada',
    'Lyrics too late': 'La letra va atrasada',
    'In sync': 'Sincronizada',
    'Not synced': 'Sin sincronizar',

    // Menús del sistema (los usa el proceso principal)
    'Open Nusa': 'Abrir Nusa',
    'Open at login': 'Abrir al iniciar sesión',
    'Don’t open at login': 'No abrir al iniciar sesión',
  };

  const LANGS = { en: 'English', es: 'Español' };
  const KEY = 'nusa.lang';
  let lang = 'en';

  function detect() {
    try { const saved = JSON.parse(localStorage.getItem(KEY)); if (LANGS[saved]) return saved; } catch {}
    return /^es\b/i.test((typeof navigator !== 'undefined' && navigator.language) || '') ? 'es' : 'en';
  }

  /** Texto en el idioma actual. Sin traducción → el inglés original.
   *  Una clave puede llevar contexto tras "|" ('Clear|tray'): en inglés se muestra solo lo anterior a la barra. */
  function t(key, vars) {
    let s = lang === 'es' && Object.prototype.hasOwnProperty.call(ES, key) ? ES[key] : key.replace(/\|.*$/, '');
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  }

  function set(next) {
    lang = LANGS[next] ? next : 'en';
    try { localStorage.setItem(KEY, JSON.stringify(lang)); } catch {}
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
    return lang;
  }

  lang = detect();
  if (typeof document !== 'undefined') document.documentElement.lang = lang;

  root.I18n = {
    t, set, ES, LANGS,
    get lang() { return lang; },
    /** Código para Intl / toLocaleDateString. */
    locale: () => (lang === 'es' ? 'es' : 'en-US'),
    /** Puntos cardinales de la qibla: en español el oeste es "O". */
    compass: (p) => (lang === 'es' ? String(p).replace(/W/g, 'O') : p),
  };
})(typeof window !== 'undefined' ? window : globalThis);
