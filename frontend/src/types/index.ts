export interface Aircraft {
  icao24: string;
  callsign: string | null;
  originCountry: string | null;
  longitude: number;
  latitude: number;
  baroAltitude: number | null;
  geoAltitude: number | null;
  onGround: boolean;
  velocity: number | null;
  trueTrack: number | null;
  verticalRate: number | null;
  squawk: string | null;
  lastContact: number | null;
}

export interface Vessel {
  mmsi: number | null;
  name: string | null;
  callsign: string | null;
  longitude: number;
  latitude: number;
  speed: number | null;
  heading: number | null;
  course: number | null;
  typeCode: number | null;
  typeLabel: string | null;
  destination: string | null;
  navStatus: number | null;
  lastUpdate: string | null;
}

export interface SnapshotPayload<T> {
  updatedAt: string | null;
  count: number;
  items: T[];
  error: string | null;
}

export type SelectedEntity =
  | { type: 'aircraft'; data: Aircraft }
  | { type: 'vessel'; data: Vessel }
  | null;

export interface LayerVisibility {
  flights: boolean;
  ships: boolean;
}
