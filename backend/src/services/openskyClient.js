import { SnapshotCache } from '../util/cache.js';

const OPENSKY_URL = 'https://opensky-network.org/api/states/all';

export const flightsCache = new SnapshotCache('flights');

/**
 * Indices del vector de estado devuelto por OpenSky.
 * Referencia: https://openskynetwork.github.io/opensky-api/rest.html
 */
const IDX = {
  icao24: 0,
  callsign: 1,
  originCountry: 2,
  timePosition: 3,
  lastContact: 4,
  longitude: 5,
  latitude: 6,
  baroAltitude: 7,
  onGround: 8,
  velocity: 9,
  trueTrack: 10,
  verticalRate: 11,
  geoAltitude: 13,
  squawk: 14,
  spi: 15,
};

function mapStateVector(vector) {
  const longitude = vector[IDX.longitude];
  const latitude = vector[IDX.latitude];
  if (longitude == null || latitude == null) return null;

  return {
    icao24: vector[IDX.icao24],
    callsign: vector[IDX.callsign]?.trim() || null,
    originCountry: vector[IDX.originCountry] ?? null,
    longitude,
    latitude,
    baroAltitude: vector[IDX.baroAltitude],
    geoAltitude: vector[IDX.geoAltitude],
    onGround: Boolean(vector[IDX.onGround]),
    velocity: vector[IDX.velocity],
    trueTrack: vector[IDX.trueTrack],
    verticalRate: vector[IDX.verticalRate],
    squawk: vector[IDX.squawk] ?? null,
    lastContact: vector[IDX.lastContact],
  };
}

function buildAuthHeader() {
  const user = process.env.OPENSKY_USERNAME;
  const pass = process.env.OPENSKY_PASSWORD;
  if (!user || !pass) return {};
  const token = Buffer.from(`${user}:${pass}`).toString('base64');
  return { Authorization: `Basic ${token}` };
}

export async function pollOpenSky() {
  try {
    const res = await fetch(OPENSKY_URL, {
      headers: buildAuthHeader(),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      throw new Error(`OpenSky respondio ${res.status} ${res.statusText}`);
    }

    const json = await res.json();
    const states = Array.isArray(json.states) ? json.states : [];
    const aircraft = states.map(mapStateVector).filter(Boolean);

    flightsCache.set(aircraft);
    console.log(`[opensky] ${aircraft.length} aeronaves con posicion valida`);
  } catch (err) {
    flightsCache.setError(err);
    console.error('[opensky] error al consultar la API:', err.message);
  }
}

export function startOpenSkyPolling() {
  const intervalMs = Number(process.env.OPENSKY_POLL_INTERVAL_MS) || 15000;
  pollOpenSky();
  return setInterval(pollOpenSky, intervalMs);
}
