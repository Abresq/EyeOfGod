import { useCallback, useMemo, useState } from 'react';
import './App.css';
import Globe from './components/globe/Globe';
import HUDFrame from './components/hud/HUDFrame';
import TopBar from './components/hud/TopBar';
import Counters from './components/hud/Counters';
import LayerToggles from './components/hud/LayerToggles';
import InfoPanel from './components/hud/InfoPanel';
import StatusFooter from './components/hud/StatusFooter';
import { useSnapshot } from './hooks/useSnapshot';
import type { Aircraft, SelectedEntity, Vessel } from './types';

export default function App() {
  const flights = useSnapshot<Aircraft>('/api/flights', 15000);
  const ships = useSnapshot<Vessel>('/api/ships', 20000);

  const [showFlights, setShowFlights] = useState(true);
  const [showShips, setShowShips] = useState(true);
  const [selected, setSelected] = useState<SelectedEntity>(null);

  const aircraft = useMemo(() => flights.items, [flights.items]);
  const vessels = useMemo(() => ships.items, [ships.items]);

  const handleSelect = useCallback((entity: SelectedEntity) => setSelected(entity), []);
  const handleClose = useCallback(() => setSelected(null), []);

  return (
    <div className="app-shell">
      <Globe
        aircraft={aircraft}
        vessels={vessels}
        showFlights={showFlights}
        showShips={showShips}
        selected={selected}
        onSelect={handleSelect}
      />

      <HUDFrame />
      <TopBar />
      <Counters
        aircraftCount={flights.count}
        vesselCount={ships.count}
        flightsError={flights.error}
        shipsError={ships.error}
      />
      <LayerToggles
        showFlights={showFlights}
        showShips={showShips}
        onToggleFlights={() => setShowFlights((v) => !v)}
        onToggleShips={() => setShowShips((v) => !v)}
      />
      <StatusFooter
        flightsUpdatedAt={flights.updatedAt}
        shipsUpdatedAt={ships.updatedAt}
        flightsError={flights.error}
        shipsError={ships.error}
      />
      <InfoPanel selected={selected} onClose={handleClose} />
    </div>
  );
}
