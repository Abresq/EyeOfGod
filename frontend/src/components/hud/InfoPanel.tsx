import type { SelectedEntity } from '../../types';
import {
  formatAltitude,
  formatHeading,
  formatSpeedFromMs,
  formatSpeedKnots,
  formatTimeAgo,
  naOr,
} from '../../utils/format';

interface InfoPanelProps {
  selected: SelectedEntity;
  onClose: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  const isNA = value === 'N/D';
  return (
    <div className="info-panel__row">
      <span className="k">{label}</span>
      <span className={`v ${isNA ? 'na' : ''}`}>{value}</span>
    </div>
  );
}

export default function InfoPanel({ selected, onClose }: InfoPanelProps) {
  if (!selected) return null;

  if (selected.type === 'aircraft') {
    const a = selected.data;
    return (
      <div className="info-panel hud-panel">
        <div className="info-panel__header">
          <span className="info-panel__title glow-cyan">✈ {naOr(a.callsign) || 'AERONAVE'}</span>
          <button className="info-panel__close" onClick={onClose}>
            ✕
          </button>
        </div>
        <Row label="Indicativo" value={naOr(a.callsign)} />
        <Row label="Pais de origen" value={naOr(a.originCountry)} />
        {/* OpenSky (capa gratuita) no reporta aeropuerto de origen/destino */}
        <Row label="Aeropuerto de origen" value="N/D" />
        <Row label="Aeropuerto de destino" value="N/D" />
        <Row label="Altitud barometrica" value={formatAltitude(a.baroAltitude)} />
        <Row label="Altitud geometrica" value={formatAltitude(a.geoAltitude)} />
        <Row label="Velocidad" value={formatSpeedFromMs(a.velocity)} />
        <Row label="Rumbo" value={formatHeading(a.trueTrack)} />
        <Row label="En tierra" value={a.onGround ? 'SI' : 'NO'} />
        <Row label="Transpondedor (squawk)" value={naOr(a.squawk)} />
        <Row label="Ultimo contacto" value={formatTimeAgo(a.lastContact)} />
        <Row label="ICAO24" value={naOr(a.icao24)} />
      </div>
    );
  }

  const v = selected.data;
  return (
    <div className="info-panel hud-panel">
      <div className="info-panel__header">
        <span className="info-panel__title glow-green">⚓ {naOr(v.name) || 'BUQUE'}</span>
        <button className="info-panel__close" onClick={onClose}>
          ✕
        </button>
      </div>
      <Row label="Nombre" value={naOr(v.name)} />
      <Row label="Indicativo" value={naOr(v.callsign)} />
      <Row label="Tipo" value={naOr(v.typeLabel)} />
      <Row label="Velocidad" value={formatSpeedKnots(v.speed)} />
      <Row label="Rumbo" value={formatHeading(v.heading)} />
      {/* AIS no transmite el puerto de origen, solo el destino declarado */}
      <Row label="Puerto de origen" value="N/D" />
      <Row label="Destino declarado" value={naOr(v.destination)} />
      <Row label="MMSI" value={naOr(v.mmsi)} />
      <Row label="Ultimo reporte" value={formatTimeAgo(v.lastUpdate)} />
    </div>
  );
}
