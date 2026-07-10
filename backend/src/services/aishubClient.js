import { SnapshotCache } from '../util/cache.js';

const AISHUB_URL = 'https://data.aishub.net/ws.php';

export const shipsCache = new SnapshotCache('ships');

// Mapeo estandar (parcial) de codigos de tipo de nave AIS -> etiqueta legible.
// Es una tabla de referencia publica del estandar AIS, no un dato inventado.
const SHIP_TYPE_LABELS = {
  30: 'Pesquero',
  31: 'Remolcador',
  32: 'Remolcador',
  35: 'Militar',
  36: 'Velero',
  37: 'Embarcacion de recreo',
  52: 'Remolcador portuario',
  60: 'Pasajeros',
  61: 'Pasajeros',
  62: 'Pasajeros',
  63: 'Pasajeros',
  64: 'Pasajeros',
  65: 'Pasajeros',
  66: 'Pasajeros',
  67: 'Pasajeros',
  68: 'Pasajeros',
  69: 'Pasajeros',
  70: 'Carga',
  71: 'Carga',
  72: 'Carga',
  73: 'Carga',
  74: 'Carga',
  75: 'Carga',
  76: 'Carga',
  77: 'Carga',
  78: 'Carga',
  79: 'Carga',
  80: 'Tanque',
  81: 'Tanque',
  82: 'Tanque',
  83: 'Tanque',
  84: 'Tanque',
  85: 'Tanque',
  86: 'Tanque',
  87: 'Tanque',
  88: 'Tanque',
  89: 'Tanque',
};

function shipTypeLabel(code) {
  if (code == null) return null;
  return SHIP_TYPE_LABELS[code] ?? null;
}

function mapVessel(record) {
  const longitude = record.LONGITUDE ?? record.LON;
  const latitude = record.LATITUDE ?? record.LAT;
  if (longitude == null || latitude == null) return null;

  // HEADING 511 significa "no disponible" en el estandar AIS.
  const rawHeading = record.HEADING;
  const heading = rawHeading != null && rawHeading !== 511 ? rawHeading : null;

  return {
    mmsi: record.MMSI ?? null,
    name: record.NAME?.trim() || null,
    callsign: record.CALLSIGN?.trim() || null,
    longitude,
    latitude,
    speed: record.SOG ?? null,
    heading: heading ?? record.COG ?? null,
    course: record.COG ?? null,
    typeCode: record.TYPE ?? null,
    typeLabel: shipTypeLabel(record.TYPE),
    destination: record.DEST?.trim() || null,
    navStatus: record.NAVSTAT ?? null,
    lastUpdate: record.TIME ?? null,
  };
}

function extractRecords(json) {
  // Respuesta tipica: [ { ERROR, RECORDS, ... }, [ ...naves ] ]
  if (Array.isArray(json) && Array.isArray(json[1])) {
    const meta = json[0];
    if (meta?.ERROR) {
      throw new Error(meta.ERROR_MESSAGE || 'AISHub devolvio un error');
    }
    return json[1];
  }
  if (Array.isArray(json)) return json;
  return [];
}

export async function pollAISHub() {
  const username = process.env.AISHUB_USERNAME;
  if (!username) {
    shipsCache.setError(
      'AISHUB_USERNAME no esta configurado - capa de buques deshabilitada'
    );
    return;
  }

  try {
    const url = new URL(AISHUB_URL);
    url.searchParams.set('username', username);
    url.searchParams.set('format', '1');
    url.searchParams.set('output', 'json');
    url.searchParams.set('compress', '0');

    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) {
      throw new Error(`AISHub respondio ${res.status} ${res.statusText}`);
    }

    const json = await res.json();
    const records = extractRecords(json);
    const vessels = records.map(mapVessel).filter(Boolean);

    shipsCache.set(vessels);
    console.log(`[aishub] ${vessels.length} buques con posicion valida`);
  } catch (err) {
    shipsCache.setError(err);
    console.error('[aishub] error al consultar la API:', err.message);
  }
}

export function startAISHubPolling() {
  const intervalMs = Number(process.env.AISHUB_POLL_INTERVAL_MS) || 60000;
  pollAISHub();
  return setInterval(pollAISHub, intervalMs);
}
