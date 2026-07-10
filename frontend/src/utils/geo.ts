import * as THREE from 'three';

/**
 * Convierte coordenadas lat/lon (grados) a un punto sobre una esfera de
 * radio dado. Convencion estandar de mapeo equirectangular.
 */
export function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Calcula el punto destino a lo largo de un circulo maximo dado un punto de
 * partida, un rumbo (grados, 0 = norte) y una distancia angular (radianes).
 * Formula estandar de navegacion esferica.
 */
export function destinationPoint(
  lat: number,
  lon: number,
  bearingDeg: number,
  angularDistance: number
): { lat: number; lon: number } {
  const phi1 = (lat * Math.PI) / 180;
  const lambda1 = (lon * Math.PI) / 180;
  const theta = (bearingDeg * Math.PI) / 180;
  const delta = angularDistance;

  const sinPhi2 =
    Math.sin(phi1) * Math.cos(delta) + Math.cos(phi1) * Math.sin(delta) * Math.cos(theta);
  const phi2 = Math.asin(THREE.MathUtils.clamp(sinPhi2, -1, 1));

  const y = Math.sin(theta) * Math.sin(delta) * Math.cos(phi1);
  const x = Math.cos(delta) - Math.sin(phi1) * sinPhi2;
  const lambda2 = lambda1 + Math.atan2(y, x);

  return {
    lat: (phi2 * 180) / Math.PI,
    lon: (((lambda2 * 180) / Math.PI + 540) % 360) - 180,
  };
}
