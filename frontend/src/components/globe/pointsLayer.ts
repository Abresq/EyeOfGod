import * as THREE from 'three';
import { latLonToVector3, destinationPoint } from '../../utils/geo';

/** Genera una textura de punto circular con desvanecido suave (glow),
 * generada en tiempo de ejecucion via canvas - sin assets externos. */
function createGlowSprite(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

let sharedGlowSprite: THREE.Texture | null = null;
function getGlowSprite(): THREE.Texture {
  if (!sharedGlowSprite) sharedGlowSprite = createGlowSprite();
  return sharedGlowSprite;
}

const DIM_FACTOR = 0.12;
const HIGHLIGHT_COLOR = new THREE.Color(0xffffff);

export interface PointsLayerOptions<T> {
  radius: number;
  color: number;
  pointSize: number;
  trailAngularDistance: number;
  getPosition: (entity: T) => { lat: number; lon: number };
  getHeading: (entity: T) => number | null;
  getId: (entity: T) => string | number | null;
}

export class PointsLayer<T> {
  readonly group: THREE.Group;
  readonly points: THREE.Points;
  private trails: THREE.LineSegments;
  private entities: T[] = [];
  private opts: PointsLayerOptions<T>;
  private baseColor: THREE.Color;
  private dimColor: THREE.Color;

  // estado de enfasis de seleccion, reaplicado tras cada refresco de datos
  private emphasisActive = false;
  private highlightId: string | number | null = null;

  constructor(opts: PointsLayerOptions<T>) {
    this.opts = opts;
    this.baseColor = new THREE.Color(opts.color);
    this.dimColor = this.baseColor.clone().multiplyScalar(DIM_FACTOR);

    const pointsGeometry = new THREE.BufferGeometry();
    pointsGeometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    const pointsMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      vertexColors: true,
      size: opts.pointSize,
      map: getGlowSprite(),
      transparent: true,
      depthWrite: false,
      sizeAttenuation: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(pointsGeometry, pointsMaterial);

    const trailGeometry = new THREE.BufferGeometry();
    trailGeometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    const trailMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
    });
    this.trails = new THREE.LineSegments(trailGeometry, trailMaterial);

    this.group = new THREE.Group();
    this.group.add(this.trails);
    this.group.add(this.points);
  }

  update(entities: T[]) {
    this.entities = entities;
    const { radius, getPosition, getHeading, trailAngularDistance } = this.opts;

    const positions = new Float32Array(entities.length * 3);
    const trailPositions = new Float32Array(entities.length * 6);

    for (let i = 0; i < entities.length; i++) {
      const { lat, lon } = getPosition(entities[i]);
      const v = latLonToVector3(lat, lon, radius);
      positions[i * 3] = v.x;
      positions[i * 3 + 1] = v.y;
      positions[i * 3 + 2] = v.z;

      const heading = getHeading(entities[i]);
      if (heading != null) {
        const behind = destinationPoint(lat, lon, heading + 180, trailAngularDistance);
        const b = latLonToVector3(behind.lat, behind.lon, radius);
        trailPositions[i * 6] = b.x;
        trailPositions[i * 6 + 1] = b.y;
        trailPositions[i * 6 + 2] = b.z;
      } else {
        trailPositions[i * 6] = v.x;
        trailPositions[i * 6 + 1] = v.y;
        trailPositions[i * 6 + 2] = v.z;
      }
      trailPositions[i * 6 + 3] = v.x;
      trailPositions[i * 6 + 4] = v.y;
      trailPositions[i * 6 + 5] = v.z;
    }

    this.points.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.computeBoundingSphere();

    this.trails.geometry.setAttribute('position', new THREE.Float32BufferAttribute(trailPositions, 3));
    this.trails.geometry.attributes.position.needsUpdate = true;
    this.trails.geometry.computeBoundingSphere();

    this.applyEmphasisColors();
  }

  /**
   * active = existe una seleccion en curso (en esta capa o en la otra).
   * highlightId = id de la entidad de ESTA capa que debe resaltarse, o null
   * si la seleccion pertenece a la otra capa (en cuyo caso toda esta capa
   * se atenua).
   */
  setEmphasis(active: boolean, highlightId: string | number | null) {
    this.emphasisActive = active;
    this.highlightId = highlightId;
    this.applyEmphasisColors();
  }

  private applyEmphasisColors() {
    const n = this.entities.length;
    const pointColors = new Float32Array(n * 3);
    const trailColors = new Float32Array(n * 6);
    const { getId } = this.opts;

    for (let i = 0; i < n; i++) {
      let c: THREE.Color;
      if (!this.emphasisActive) {
        c = this.baseColor;
      } else if (this.highlightId != null && getId(this.entities[i]) === this.highlightId) {
        c = HIGHLIGHT_COLOR;
      } else {
        c = this.dimColor;
      }
      pointColors[i * 3] = c.r;
      pointColors[i * 3 + 1] = c.g;
      pointColors[i * 3 + 2] = c.b;
      trailColors[i * 6] = c.r;
      trailColors[i * 6 + 1] = c.g;
      trailColors[i * 6 + 2] = c.b;
      trailColors[i * 6 + 3] = c.r;
      trailColors[i * 6 + 4] = c.g;
      trailColors[i * 6 + 5] = c.b;
    }

    this.points.geometry.setAttribute('color', new THREE.Float32BufferAttribute(pointColors, 3));
    this.points.geometry.attributes.color.needsUpdate = true;
    this.trails.geometry.setAttribute('color', new THREE.Float32BufferAttribute(trailColors, 3));
    this.trails.geometry.attributes.color.needsUpdate = true;
  }

  /** Tamano de punto en pixeles (sizeAttenuation esta desactivado a
   * proposito: se controla manualmente segun el zoom, ver Globe.tsx). */
  setPointSize(size: number) {
    (this.points.material as THREE.PointsMaterial).size = size;
  }

  setVisible(visible: boolean) {
    this.group.visible = visible;
  }

  entityAt(index: number): T | undefined {
    return this.entities[index];
  }

  indexOfId(id: string | number | null): number | null {
    if (id == null) return null;
    const idx = this.entities.findIndex((e) => this.opts.getId(e) === id);
    return idx === -1 ? null : idx;
  }

  dispose() {
    this.points.geometry.dispose();
    this.trails.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
    (this.trails.material as THREE.Material).dispose();
  }
}
