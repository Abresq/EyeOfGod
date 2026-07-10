import * as THREE from 'three';
import { latLonToVector3 } from '../../utils/geo';

/**
 * Rejilla de paralelos/meridianos - da el aspecto de "globo de alambre"
 * tactico. Se agrupan todos los segmentos en una sola geometria para
 * mantener un unico draw call.
 */
export function createGridSphere(radius: number): THREE.LineSegments {
  const segments: number[] = [];
  const LAT_STEP = 15;
  const LON_STEP = 15;
  const RES = 64;

  for (let lat = -75; lat <= 75; lat += LAT_STEP) {
    for (let i = 0; i < RES; i++) {
      const lonA = (360 / RES) * i;
      const lonB = (360 / RES) * (i + 1);
      const a = latLonToVector3(lat, lonA, radius);
      const b = latLonToVector3(lat, lonB, radius);
      segments.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }

  for (let lon = 0; lon < 360; lon += LON_STEP) {
    for (let i = 0; i < RES / 2; i++) {
      const latA = -90 + (180 / (RES / 2)) * i;
      const latB = -90 + (180 / (RES / 2)) * (i + 1);
      const a = latLonToVector3(latA, lon, radius);
      const b = latLonToVector3(latB, lon, radius);
      segments.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(segments, 3));

  const material = new THREE.LineBasicMaterial({
    color: 0x4df3ff,
    transparent: true,
    opacity: 0.25,
  });

  return new THREE.LineSegments(geometry, material);
}

const GLOW_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLOW_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uRadius;
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 2.5);

    float normalizedY = clamp(vPosition.y / uRadius * 0.5 + 0.5, 0.0, 1.0);
    float scanPos = fract(uTime * 0.045);
    float band = abs(normalizedY - scanPos);
    float scanLine = 1.0 - smoothstep(0.0, 0.004, band);

    float alpha = fresnel * 0.4 + scanLine * 0.18;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export interface GlowShell {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
}

/** Capa exterior semitransparente con brillo de borde (Fresnel) y un barrido
 * de escaneo horizontal pulsante - el efecto "holografico" del globo. */
export function createGlowShell(radius: number): GlowShell {
  const geometry = new THREE.SphereGeometry(radius * 1.015, 64, 48);
  const material = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERTEX_SHADER,
    fragmentShader: GLOW_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x4df3ff) },
      uRadius: { value: radius * 1.015 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  return { mesh: new THREE.Mesh(geometry, material), material };
}

export function createStarfield(count: number, minRadius: number, maxRadius: number): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = THREE.MathUtils.randFloat(minRadius, maxRadius);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0x1a4d55,
    size: 1.1,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.6,
  });

  return new THREE.Points(geometry, material);
}
