// Ubicación (para el clima y la hora): lista de ciudades y forma de los lugares detectados.
// Reemplaza a la parte de ubicación del antiguo prayer.js.
(function (root) {
  const CITIES = [
    ['Buenos Aires', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'], ['Córdoba', -31.4201, -64.1888, 'America/Argentina/Cordoba'],
    ['Rosario', -32.9442, -60.6505, 'America/Argentina/Buenos_Aires'], ['Mendoza', -32.8895, -68.8458, 'America/Argentina/Mendoza'],
    ['La Plata', -34.9205, -57.9536, 'America/Argentina/Buenos_Aires'], ['Mar del Plata', -38.0055, -57.5426, 'America/Argentina/Buenos_Aires'],
    ['Tucumán', -26.8083, -65.2176, 'America/Argentina/Tucuman'], ['Salta', -24.7821, -65.4232, 'America/Argentina/Salta'],
    ['Montevideo', -34.9011, -56.1645, 'America/Montevideo'], ['Asunción', -25.2637, -57.5759, 'America/Asuncion'],
    ['Santiago', -33.4489, -70.6693, 'America/Santiago'], ['Lima', -12.0464, -77.0428, 'America/Lima'],
    ['Bogotá', 4.711, -74.0721, 'America/Bogota'], ['Quito', -0.1807, -78.4678, 'America/Guayaquil'],
    ['La Paz', -16.4897, -68.1193, 'America/La_Paz'], ['Caracas', 10.4806, -66.9036, 'America/Caracas'],
    ['Ciudad de México', 19.4326, -99.1332, 'America/Mexico_City'], ['Guadalajara', 20.6597, -103.3496, 'America/Mexico_City'],
    ['Monterrey', 25.6866, -100.3161, 'America/Monterrey'], ['San José', 9.9281, -84.0907, 'America/Costa_Rica'],
    ['Ciudad de Panamá', 8.9824, -79.5199, 'America/Panama'], ['Santo Domingo', 18.4861, -69.9312, 'America/Santo_Domingo'],
    ['São Paulo', -23.5505, -46.6333, 'America/Sao_Paulo'], ['Madrid', 40.4168, -3.7038, 'Europe/Madrid'],
  ].map(([name, lat, lon, tz]) => ({ name, lat, lon, tz, zone: zoneLabel(tz) }));

  /** Etiqueta de la zona horaria: "GMT-3", "GMT-6", ... */
  function zoneLabel(tz) {
    try {
      return new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value || tz;
    } catch { return tz; }
  }

  /** Lugar libre (resultado de la detección de ubicación): { name, lat, lon, tz } → misma forma que CITIES. */
  function place({ name, lat, lon, tz }) {
    let zone = tz;
    try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { zone = CITIES[0].tz; }
    return { name: String(name || 'Current location'), lat: +lat, lon: +lon, tz: zone, zone: zoneLabel(zone) };
  }

  root.Place = { CITIES, place, zoneLabel, city: (name) => CITIES.find((c) => c.name === name) || CITIES[0] };
})(typeof window !== 'undefined' ? window : globalThis);
