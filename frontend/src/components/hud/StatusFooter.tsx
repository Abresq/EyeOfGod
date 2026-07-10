interface StatusFooterProps {
  flightsUpdatedAt: string | null;
  shipsUpdatedAt: string | null;
  flightsError: string | null;
  shipsError: string | null;
}

function formatClock(iso: string | null): string {
  if (!iso) return '--:--:--';
  const d = new Date(iso);
  return d.toLocaleTimeString('es-ES', { hour12: false });
}

export default function StatusFooter({
  flightsUpdatedAt,
  shipsUpdatedAt,
  flightsError,
  shipsError,
}: StatusFooterProps) {
  return (
    <div className="status-footer hud-panel">
      <div>OPENSKY NETWORK · ultima actualizacion {formatClock(flightsUpdatedAt)}</div>
      <div>AISHUB · ultima actualizacion {formatClock(shipsUpdatedAt)}</div>
      {flightsError && <div style={{ color: 'var(--color-amber)' }}>⚠ vuelos: {flightsError}</div>}
      {shipsError && <div style={{ color: 'var(--color-amber)' }}>⚠ buques: {shipsError}</div>}
    </div>
  );
}
