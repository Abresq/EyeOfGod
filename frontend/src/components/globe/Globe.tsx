import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createGridSphere, createGlowShell, createStarfield } from './sceneObjects';
import { buildContinents } from './continents';
import { PointsLayer } from './pointsLayer';
import { buildSelectionMarker } from './routeLine';
import type { Aircraft, Vessel, SelectedEntity } from '../../types';

const GLOBE_RADIUS = 2;

// Tamano de punto (px) segun distancia de camara: mientras mas cerca
// (zoom in), mas chicos los puntos - para poder distinguir aeronaves/
// buques muy juntos en vez de que se fundan en un solo blob.
const AIRCRAFT_SIZE_RANGE: [number, number] = [3, 8];
const SHIP_SIZE_RANGE: [number, number] = [2.5, 6.5];

interface GlobeProps {
  aircraft: Aircraft[];
  vessels: Vessel[];
  showFlights: boolean;
  showShips: boolean;
  selected: SelectedEntity;
  onSelect: (entity: SelectedEntity) => void;
}

interface SceneRefs {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  glowMaterial: THREE.ShaderMaterial;
  flightsLayer: PointsLayer<Aircraft>;
  shipsLayer: PointsLayer<Vessel>;
  selectionGroup: THREE.Group;
  raycaster: THREE.Raycaster;
  clock: THREE.Clock;
  animationId: number;
  showFlights: boolean;
  showShips: boolean;
}

export default function Globe({ aircraft, vessels, showFlights, showShips, selected, onSelect }: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneRefs | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // ---- inicializacion unica de la escena three.js ----
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 9;
    controls.rotateSpeed = 0.5;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;
    // Interaccion manual pausa el auto-rotate de forma permanente para este paso.
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
    });

    const grid = createGridSphere(GLOBE_RADIUS);
    scene.add(grid);

    const continents = buildContinents(GLOBE_RADIUS);
    scene.add(continents);

    const { mesh: glowShell, material: glowMaterial } = createGlowShell(GLOBE_RADIUS);
    scene.add(glowShell);

    const starfield = createStarfield(1400, 20, 60);
    scene.add(starfield);

    const flightsLayer = new PointsLayer<Aircraft>({
      radius: GLOBE_RADIUS,
      color: 0x4df3ff,
      pointSize: 0.045,
      trailAngularDistance: 0.01,
      getPosition: (a) => ({ lat: a.latitude, lon: a.longitude }),
      getHeading: (a) => a.trueTrack,
      getId: (a) => a.icao24,
    });
    scene.add(flightsLayer.group);

    const shipsLayer = new PointsLayer<Vessel>({
      radius: GLOBE_RADIUS,
      color: 0x39ff8f,
      pointSize: 0.038,
      trailAngularDistance: 0.004,
      getPosition: (s) => ({ lat: s.latitude, lon: s.longitude }),
      getHeading: (s) => s.heading,
      getId: (s) => s.mmsi,
    });
    scene.add(shipsLayer.group);

    const selectionGroup = new THREE.Group();
    scene.add(selectionGroup);

    scene.add(new THREE.AmbientLight(0xffffff, 1));

    const raycaster = new THREE.Raycaster();
    raycaster.params.Points = { threshold: 0.045 };
    const clock = new THREE.Clock();

    const refs: SceneRefs = {
      renderer,
      scene,
      camera,
      controls,
      glowMaterial,
      flightsLayer,
      shipsLayer,
      selectionGroup,
      raycaster,
      clock,
      animationId: 0,
      showFlights: true,
      showShips: true,
    };
    sceneRef.current = refs;

    function updateDynamicPointSizes() {
      const distance = camera.position.distanceTo(controls.target);
      const t = THREE.MathUtils.clamp(
        (distance - controls.minDistance) / (controls.maxDistance - controls.minDistance),
        0,
        1
      );
      flightsLayer.setPointSize(THREE.MathUtils.lerp(AIRCRAFT_SIZE_RANGE[0], AIRCRAFT_SIZE_RANGE[1], t));
      shipsLayer.setPointSize(THREE.MathUtils.lerp(SHIP_SIZE_RANGE[0], SHIP_SIZE_RANGE[1], t));
    }
    updateDynamicPointSizes();
    controls.addEventListener('change', updateDynamicPointSizes);

    function animate() {
      refs.animationId = requestAnimationFrame(animate);
      controls.update();
      glowMaterial.uniforms.uTime.value = clock.getElapsedTime();
      renderer.render(scene, camera);
    }
    animate();

    // ---- click vs. arrastre ----
    let downPos = { x: 0, y: 0 };
    let downTime = 0;

    function handlePointerDown(e: PointerEvent) {
      downPos = { x: e.clientX, y: e.clientY };
      downTime = performance.now();
    }

    function handlePointerUp(e: PointerEvent) {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      const elapsed = performance.now() - downTime;
      if (dist > 6 || elapsed > 500) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);

      const candidates: THREE.Object3D[] = [];
      if (refs.showFlights) candidates.push(flightsLayer.points);
      if (refs.showShips) candidates.push(shipsLayer.points);
      if (candidates.length === 0) return;

      const hits = raycaster.intersectObjects(candidates, false);
      if (hits.length === 0) {
        onSelectRef.current(null);
        return;
      }

      const hit = hits[0];
      if (hit.index == null) return;
      if (hit.object === flightsLayer.points) {
        const entity = flightsLayer.entityAt(hit.index);
        if (entity) onSelectRef.current({ type: 'aircraft', data: entity });
      } else if (hit.object === shipsLayer.points) {
        const entity = shipsLayer.entityAt(hit.index);
        if (entity) onSelectRef.current({ type: 'vessel', data: entity });
      }
    }

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const { clientWidth, clientHeight } = container;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(refs.animationId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.removeEventListener('change', updateDynamicPointSizes);
      controls.dispose();
      flightsLayer.dispose();
      shipsLayer.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
      sceneRef.current = null;
    };
  }, []);

  // ---- actualizar datos de vuelos ----
  useEffect(() => {
    sceneRef.current?.flightsLayer.update(aircraft);
  }, [aircraft]);

  // ---- actualizar datos de buques ----
  useEffect(() => {
    sceneRef.current?.shipsLayer.update(vessels);
  }, [vessels]);

  // ---- visibilidad de capas ----
  useEffect(() => {
    const refs = sceneRef.current;
    if (!refs) return;
    refs.showFlights = showFlights;
    refs.flightsLayer.setVisible(showFlights);
  }, [showFlights]);

  useEffect(() => {
    const refs = sceneRef.current;
    if (!refs) return;
    refs.showShips = showShips;
    refs.shipsLayer.setVisible(showShips);
  }, [showShips]);

  // ---- marcador de seleccion + vector de rumbo + enfasis visual ----
  useEffect(() => {
    const refs = sceneRef.current;
    if (!refs) return;

    while (refs.selectionGroup.children.length) {
      const child = refs.selectionGroup.children.pop()!;
      refs.selectionGroup.remove(child);
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    }

    const aircraftId = selected?.type === 'aircraft' ? selected.data.icao24 : null;
    const vesselId = selected?.type === 'vessel' ? selected.data.mmsi : null;
    refs.flightsLayer.setEmphasis(!!selected, aircraftId);
    refs.shipsLayer.setEmphasis(!!selected, vesselId);

    if (!selected) return;

    const heading = selected.type === 'aircraft' ? selected.data.trueTrack : selected.data.heading;
    const marker = buildSelectionMarker(
      GLOBE_RADIUS,
      selected.data.latitude,
      selected.data.longitude,
      heading
    );
    refs.selectionGroup.add(marker);
  }, [selected]);

  return <div ref={containerRef} className="globe-canvas-container" />;
}
