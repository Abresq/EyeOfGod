import * as THREE from 'three';
import { feature } from 'topojson-client';
import landTopology from 'world-atlas/land-110m.json';
import { latLonToVector3 } from '../../utils/geo';

const TEXTURE_WIDTH = 2048;
const TEXTURE_HEIGHT = 1024;

/**
 * Convierte lon/lat a coordenadas de canvas usando la misma convencion que
 * latLonToVector3 + la parametrizacion UV por defecto de THREE.SphereGeometry,
 * para que el relleno (textura) y las lineas de costa (geometria 3D) queden
 * perfectamente alineados sobre la esfera.
 */
function project(lon: number, lat: number): [number, number] {
  const x = ((lon + 180) / 360) * TEXTURE_WIDTH;
  const y = ((90 - lat) / 180) * TEXTURE_HEIGHT;
  return [x, y];
}

/**
 * Dibuja el relleno semitransparente de los continentes como una textura
 * (canvas 2D, regla de relleno "evenodd" para que los huecos - lagos
 * interiores, mares interiores - se recorten correctamente) y las lineas de
 * costa como geometria 3D independiente.
 *
 * Los tramos de anillo que saltan el antimeridiano (ej. costa oriental de
 * Rusia) se cortan en vez de dibujarse como una linea/franja que atraviesa
 * todo el mapa - queda una costura minima ahi, aceptable para este paso.
 */
export function buildContinents(radius: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'continents';

  const geo = feature(landTopology, (landTopology as any).objects.land) as {
    type: string;
    features: Array<{ geometry: { type: string; coordinates: any } }>;
  };

  const polygons: number[][][][] = geo.features.flatMap((f) => {
    if (f.geometry.type === 'Polygon') return [f.geometry.coordinates];
    if (f.geometry.type === 'MultiPolygon') return f.geometry.coordinates;
    return [];
  });

  // ---- relleno via textura canvas ----
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_WIDTH;
  canvas.height = TEXTURE_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT);
  ctx.fillStyle = '#39ff8f';

  for (const polygon of polygons) {
    ctx.beginPath();
    for (const ring of polygon) {
      let prevLon: number | null = null;
      for (let i = 0; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        const [x, y] = project(lon, lat);
        if (prevLon === null || Math.abs(lon - prevLon) > 180) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
        prevLon = lon;
      }
      ctx.closePath();
    }
    ctx.fill('evenodd');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;

  const fillGeometry = new THREE.SphereGeometry(radius * 1.002, 96, 64);
  const fillMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  group.add(new THREE.Mesh(fillGeometry, fillMaterial));

  // ---- lineas de costa (geometria 3D real, brillante) ----
  const linePositions: number[] = [];
  const lineRadius = radius * 1.004;

  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (let i = 0; i < ring.length; i++) {
        const [lonA, latA] = ring[i];
        const [lonB, latB] = ring[(i + 1) % ring.length];
        if (Math.abs(lonA - lonB) > 180) continue;
        const a = latLonToVector3(latA, lonA, lineRadius);
        const b = latLonToVector3(latB, lonB, lineRadius);
        linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }

  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x39ff8f,
    transparent: true,
    opacity: 0.55,
  });
  group.add(new THREE.LineSegments(lineGeometry, lineMaterial));

  return group;
}
