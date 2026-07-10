import * as THREE from 'three';
import { latLonToVector3, destinationPoint } from '../../utils/geo';

const FORWARD_ANGULAR_DISTANCE = 0.12; // ~ proyeccion de rumbo hacia adelante
const RETICLE_COLOR = 0xffb84d;

/**
 * Construye el indicador de seleccion: un reticulo de "objetivo fijado"
 * sobre la posicion actual y, si hay rumbo disponible, un vector
 * proyectado hacia adelante siguiendo un circulo maximo. No se inventa un
 * origen: si la API no lo da, solo se muestra posicion + vector de rumbo.
 */
export function buildSelectionMarker(
  radius: number,
  lat: number,
  lon: number,
  heading: number | null
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'selection-marker';

  const position = latLonToVector3(lat, lon, radius * 1.01);

  const reticle = new THREE.Group();
  const ringGeom = new THREE.RingGeometry(0.028, 0.034, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: RETICLE_COLOR,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeom, ringMat);
  ring.position.copy(position);
  ring.lookAt(0, 0, 0);
  reticle.add(ring);

  const crossGeom = new THREE.BufferGeometry();
  const c = 0.02;
  crossGeom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-c, 0, 0, c, 0, 0, 0, -c, 0, 0, c, 0], 3)
  );
  const cross = new THREE.LineSegments(
    crossGeom,
    new THREE.LineBasicMaterial({ color: RETICLE_COLOR, transparent: true, opacity: 0.9 })
  );
  cross.position.copy(position);
  cross.lookAt(0, 0, 0);
  reticle.add(cross);

  group.add(reticle);

  if (heading != null) {
    const segmentsCount = 40;
    const linePoints: number[] = [];
    for (let i = 0; i <= segmentsCount; i++) {
      const t = (i / segmentsCount) * FORWARD_ANGULAR_DISTANCE;
      const dest = destinationPoint(lat, lon, heading, t);
      const v = latLonToVector3(dest.lat, dest.lon, radius * 1.012);
      linePoints.push(v.x, v.y, v.z);
    }
    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(linePoints, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: RETICLE_COLOR,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(lineGeom, lineMat);
    group.add(line);

    const tip = destinationPoint(lat, lon, heading, FORWARD_ANGULAR_DISTANCE);
    const tipVec = latLonToVector3(tip.lat, tip.lon, radius * 1.012);
    const tipGeom = new THREE.SphereGeometry(0.01, 8, 8);
    const tipMat = new THREE.MeshBasicMaterial({ color: RETICLE_COLOR });
    const tipMesh = new THREE.Mesh(tipGeom, tipMat);
    tipMesh.position.copy(tipVec);
    group.add(tipMesh);
  }

  return group;
}
