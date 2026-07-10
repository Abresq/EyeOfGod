export function naOr(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'N/D';
  return String(value);
}

export function formatAltitude(meters: number | null): string {
  if (meters == null) return 'N/D';
  return `${Math.round(meters).toLocaleString('es')} m`;
}

export function formatSpeedFromMs(ms: number | null): string {
  if (ms == null) return 'N/D';
  return `${Math.round(ms * 3.6).toLocaleString('es')} km/h`;
}

export function formatSpeedKnots(knots: number | null): string {
  if (knots == null) return 'N/D';
  return `${knots.toLocaleString('es')} nudos`;
}

export function formatHeading(deg: number | null): string {
  if (deg == null) return 'N/D';
  return `${Math.round(deg)}°`;
}

export function formatVerticalRate(msRate: number | null): string {
  if (msRate == null) return 'N/D';
  const sign = msRate > 0 ? '▲' : msRate < 0 ? '▼' : '—';
  return `${sign} ${Math.abs(msRate).toFixed(1)} m/s`;
}

export function formatTimeAgo(timestamp: number | string | null): string {
  if (timestamp == null) return 'N/D';
  const ms = typeof timestamp === 'number' ? timestamp * 1000 : Date.parse(timestamp);
  if (Number.isNaN(ms)) return 'N/D';
  const seconds = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (seconds < 60) return `hace ${seconds}s`;
  return `hace ${Math.floor(seconds / 60)}min`;
}
