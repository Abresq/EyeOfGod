interface LayerTogglesProps {
  showFlights: boolean;
  showShips: boolean;
  onToggleFlights: () => void;
  onToggleShips: () => void;
}

export default function LayerToggles({
  showFlights,
  showShips,
  onToggleFlights,
  onToggleShips,
}: LayerTogglesProps) {
  return (
    <div className="layer-toggles hud-panel">
      <div className="hud-label">Capas</div>
      <button
        className={`layer-toggle ${showFlights ? 'active' : ''}`}
        onClick={onToggleFlights}
        aria-pressed={showFlights}
      >
        <span>Vuelos</span>
        <span className="swatch" style={{ background: '#4df3ff', boxShadow: '0 0 6px #4df3ff' }} />
      </button>
      <button
        className={`layer-toggle ${showShips ? 'active' : ''}`}
        onClick={onToggleShips}
        aria-pressed={showShips}
      >
        <span>Buques</span>
        <span className="swatch" style={{ background: '#39ff8f', boxShadow: '0 0 6px #39ff8f' }} />
      </button>
    </div>
  );
}
