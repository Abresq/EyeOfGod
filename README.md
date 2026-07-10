# EYE OF GOD

**by Abraham Esquivel**

Vigilancia global en tiempo real: un globo 3D holográfico estilo centro de
mando militar que muestra vuelos (OpenSky Network) y buques (AISHub) en
vivo sobre un mapa interactivo.

Este repositorio cubre el **Paso 1**: globo interactivo + capa de vuelos +
capa de buques + paneles de información al hacer clic + control de capas.
No incluye historial de rutas, reproducción histórica, cuentas de usuario
ni la capa de tráfico vehicular (pasos futuros).

## Arquitectura

- **`/frontend`** — React + TypeScript + Vite 6 + Three.js. Globo
  wireframe holográfico dibujado a mano (sin librerías tipo `three-globe`),
  con relleno de continentes vía textura canvas, rejilla de paralelos y
  meridianos, capa de brillo con efecto de barrido ("scan line"), y capas
  de puntos brillantes para aeronaves y buques.
- **`/backend`** — Node + Express (JavaScript plano, sin build step).
  Sondea OpenSky Network y AISHub cada cierto intervalo, cachea el
  resultado en memoria y expone `GET /api/flights` y `GET /api/ships`. El
  frontend **nunca** llama directamente a esas APIs externas — así se evita
  que cada visitante consuma el límite de peticiones por su cuenta.
- En producción, el backend también sirve el build estático del frontend
  (`frontend/dist`), así que todo se despliega como **una sola app** en
  Coolify.

## Requisitos

- Node.js 18 o superior (probado con Node 24)
- npm

## Desarrollo local

```bash
# 1. Instalar dependencias de ambos paquetes
npm run install:all

# 2. (Opcional) configurar variables de entorno del backend
cp backend/.env.example backend/.env
# Editar backend/.env si quieres usar AISHub o OpenSky autenticado

# 3. Levantar backend (puerto 3001) y frontend (puerto 5173) juntos
npm run dev
```

Abre `http://localhost:5173`. El dev server de Vite hace proxy de
`/api/*` hacia `http://localhost:3001`, así que no hace falta CORS extra
en desarrollo.

## Build de producción (una sola app)

```bash
npm run build   # compila el frontend a frontend/dist
npm start       # arranca el backend, que sirve frontend/dist + /api/*
```

Visita `http://localhost:3001`.

## Variables de entorno (backend)

Ver [`backend/.env.example`](backend/.env.example). Ninguna es
obligatoria para correr la app — sin ellas, vuelos funciona en modo
anónimo (límite de peticiones más bajo) y buques queda deshabilitado con
un aviso visible en el HUD.

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor backend (por defecto 3001) |
| `AISHUB_USERNAME` | Usuario de AISHub. **Sin esto, la capa de buques no funciona** (ver abajo) |
| `OPENSKY_USERNAME` / `OPENSKY_PASSWORD` | Credenciales opcionales de OpenSky para un límite de peticiones más alto |
| `OPENSKY_POLL_INTERVAL_MS` | Intervalo de sondeo a OpenSky (por defecto 15000) |
| `AISHUB_POLL_INTERVAL_MS` | Intervalo de sondeo a AISHub (por defecto 60000) |

### Sobre AISHub

AISHub requiere registrarte gratis en https://www.aishub.net/api y, lo
más importante, **vincula tu usuario a la IP pública del servidor que
hace las peticiones**. Esto significa que probarlo en tu máquina local no
funcionará salvo que des de alta tu IP actual temporalmente — está
pensado para funcionar desde la IP fija de tu servidor una vez
desplegado. Mientras no esté configurado, el backend simplemente reporta
la capa de buques como deshabilitada (sin inventar datos).

La cobertura de AISHub es parcial por naturaleza (zonas densas cerca de
receptores terrestres, huecos en mar abierto) — es el comportamiento
esperado, no un error.

## Decisiones de diseño y limitaciones conocidas (Paso 1)

- **Sin origen de vuelo/ruta real**: ni OpenSky ni AISHub (en su capa
  gratuita) exponen el aeropuerto/puerto de origen. Por eso, al hacer clic
  en una aeronave o buque, se dibuja únicamente su posición actual + un
  vector de rumbo proyectado sobre un círculo máximo — nunca se inventa un
  origen.
- **Rendimiento con miles de puntos**: aeronaves y buques se renderizan
  como una sola geometría de puntos por capa (`THREE.Points`), no un
  `Object3D` por aeronave — esto permite dibujar varios miles de puntos en
  un solo draw call sin problema. No se implementó culling por cámara/zoom
  en este paso porque no fue necesario para mantener fluidez incluso con
  ~7000 aeronaves simultáneas de OpenSky; si el dataset creciera
  sustancialmente, ese sería el siguiente paso de optimización.
- **Continentes**: el relleno semitransparente se genera rasterizando el
  contorno de tierra (dataset de 110m de Natural Earth, vía el paquete
  `world-atlas`) a una textura canvas, en vez de triangular los polígonos
  en 3D — es más robusto ante geometría compleja. Las masas de tierra que
  cruzan el antimeridiano (extremo oriental de Rusia, Fiyi) pueden mostrar
  una costura mínima donde el contorno se corta; es una simplificación
  aceptada para este paso.
- **Auto-rotación**: el globo rota solo hasta la primera interacción
  manual (arrastrar), momento en el que se detiene permanentemente — no
  hay lógica de "reanudar tras inactividad" en este paso, según lo
  pedido.

## Despliegue en Coolify (ARM64 / Oracle Ampere)

Este proyecto se generó siguiendo las reglas de higiene de dependencias
para ARM64: Vite 6.x (no 7/8, evita el bundler experimental "rolldown"),
sin dependencias con binarios nativos (Three.js, Express, `world-atlas` y
`topojson-client` son JS/datos puros).

1. En Coolify: **New Application** → pega la URL del repo de GitHub.
2. Tipo de app: **Node app** (no "static site" — el backend es necesario
   para el caché de las APIs).
3. Build command: `npm run build` (en la raíz del repo).
4. Start command: `npm start`.
5. Variables de entorno: agrega `AISHUB_USERNAME` (y opcionalmente las de
   OpenSky) desde el panel de Coolify.
6. Genera un dominio (`sslip.io` funciona sin configurar DNS) y despliega.

## Scripts disponibles (raíz)

| Script | Qué hace |
|---|---|
| `npm run install:all` | Instala dependencias de frontend y backend |
| `npm run dev` | Corre backend + frontend juntos en modo desarrollo |
| `npm run build` | Compila el frontend a `frontend/dist` |
| `npm start` | Arranca el backend (sirviendo el frontend ya compilado) |
