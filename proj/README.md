# CODEDSTRONG — Earth to Mars & Moon Simulator

Plataforma científica e interactiva para explorar terrenos análogos de la Tierra (Atacama, Timanfaya, Death Valley, McMurdo, Wadi Rum, Arizona, Rocas Coloradas) y compararlos con Marte y la Luna, usando imágenes y datos reales de misiones espaciales.

## Qué problema resuelve

Entender por qué se entrena en desiertos, volcanes y glaciares de la Tierra antes de viajar a otros mundos no es intuitivo. CODEDSTRONG junta en un solo lugar mapas 3D, comparaciones científicas lado a lado, simuladores de misión y modos de juego para que estudiantes, docentes y curiosos lo vean y lo practiquen.

## Funcionalidades

- **Globo 3D** de la Tierra, Marte y la Luna con marcadores de sitios.
- **Explorador de terreno** con panorámica, perfil de elevación, medición de distancia y pendiente, y comparación con deslizador.
- **Comparación científica** entre sitios terrestres y cuerpos planetarios.
- **Simulador de misiones** con evaluación y reporte en PDF.
- **Modo juego** (Tierra, Marte y Luna) con físicas, mapa táctico, progresión, logros, ranking y modo cooperativo.
- **Telemetría en vivo de la NASA**: posición de la ISS, clima marciano y fotos de rovers, con datos de respaldo si la API falla.
- **Asistente con Gemini** que explica cada sitio en tres niveles (básico, intermedio y experto).
- **Línea de tiempo**, glosario interactivo, modo docente y compartir resultados.
- **PWA** (instalable y con indicador sin conexión) e interfaz en **español e inglés**.

## Stack

TypeScript · React 19 · Vite · Tailwind CSS v4 · Three.js · Express · WebSocket (`ws`) · `@google/genai` · jsPDF · Playwright

## Instalación

Requisitos: Node.js 20 o superior (o Bun).

```bash
npm install          # o: bun install
cp .env.example .env.local
npm run dev          # http://localhost:3000
```

Variables de entorno (`.env.local`):

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `GEMINI_API_KEY` | Para el asistente de IA | Se usa solo en el servidor, nunca llega al navegador. |
| `NASA_API_KEY` | No | Por defecto usa `DEMO_KEY`, que tiene límites bajos. |
| `VITE_PLAUSIBLE_DOMAIN` | No | Activa analítica Plausible respetando la opción de exclusión del usuario. |

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (Express + Vite). |
| `npm run build` | Compila el frontend. |
| `npm start` | Ejecuta en modo producción. |
| `npm run lint` | Revisa tipos con TypeScript. |
| `npm run lint:eslint` | Revisa el código con ESLint. |
| `npm run format` | Comprueba el formato con Prettier. |
| `npm test` | Pruebas unitarias (`node:test` vía `tsx`). |
| `npm run test:e2e` | Pruebas de extremo a extremo con Playwright (con la app corriendo). |

Para las pruebas E2E instala el navegador una vez con `npx playwright install chromium`, o define `CHROMIUM_EXECUTABLE_PATH` si ya tienes uno.

## Estructura

```
server.ts            API (NASA, Gemini, coop WebSocket) y servidor estático
src/components/      Interfaz: globo, explorador, comparación, modos
src/game/            Modos de juego Tierra / Marte / Luna
src/data/            Sitios análogos, cuerpos planetarios, líneas de tiempo
src/utils/           Motor de simulación, progresión, PDF, almacenamiento
src/i18n/            Traducciones ES / EN
e2e/                 Pruebas de extremo a extremo
```

## Créditos y licencias

Las imágenes y datos provienen de misiones y agencias espaciales públicas (NASA, USGS, ESA y otras). El detalle de fuente y licencia de cada recurso está en la sección **Créditos y licencias** dentro de la aplicación. Revisa las condiciones de cada fuente antes de reutilizar o redistribuir los materiales.

## Autor

Desarrollado por **Juan Quiroga** junto con **CODEDCO**.
