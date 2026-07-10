interface CountersProps {
  aircraftCount: number;
  vesselCount: number;
  flightsError: string | null;
  shipsError: string | null;
}

function isUnconfigured(error: string | null): boolean {
  return !!error && error.includes('no esta configurado');
}

export default function Counters({ aircraftCount, vesselCount, flightsError, shipsError }: CountersProps) {
  const overallError = flightsError || shipsError;
  const onlyUnconfigured = !flightsError && isUnconfigured(shipsError);

  let statusClass = 'ok';
  let statusText = 'ENLACE ESTABLE';
  if (overallError) {
    if (onlyUnconfigured) {
      statusClass = 'warn';
      statusText = 'CAPA DE BUQUES SIN CONFIGURAR';
    } else {
      statusClass = 'error';
      statusText = 'ENLACE CON INTERFERENCIA';
    }
  }

  return (
    <div className="counters hud-panel">
      <div className="counters__row">
        <span className="hud-label">Aeronaves</span>
        <span className="counters__value glow-cyan">{aircraftCount.toLocaleString('es')}</span>
      </div>
      <div className="counters__row">
        <span className="hud-label">Buques</span>
        <span className="counters__value glow-green">{vesselCount.toLocaleString('es')}</span>
      </div>
      <div className="counters__status">
        <span className={`status-dot ${statusClass}`} />
        {statusText}
      </div>
    </div>
  );
}
