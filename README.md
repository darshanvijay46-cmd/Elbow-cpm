# ELBOW CPM — Rehabilitation workspace

Rehabilitation workspace for the Remote-Controlled Elbow CPM system. Clinic records are loaded from the local JSON REST API in `server/index.js` and stored in `server/data/records.json`. The API starts empty. Live elbow angle data is polled from the ESP32 `/data` endpoint.

Set `VITE_ESP32_URL` in `.env` to the ESP32 base URL (currently `http://192.168.1.12`). During `npm run dev`, Vite proxies `/data` to the ESP32, avoiding browser CORS restrictions. A production deployment must provide a same-origin proxy or configure the ESP32 to allow that site's origin with CORS.

    npm install
    npm run dev      # starts the API and Vite at http://localhost:5173
    npm run build    # production frontend build

The API is available at `http://localhost:3001/api/health` and exposes `GET/PUT /api/state`. To reset clinic records, stop the app and empty the arrays in `server/data/records.json`.

Routes: /login · /therapist/{dashboard,patients,device-control,monitoring,sessions,reports,settings} · /patient/{dashboard,rehabilitation,session,progress,profile}

Stack: React, Vite, Tailwind, Motion for React, GSAP ScrollTrigger, Three.js / React Three Fiber, Recharts.
Page, list and row transitions animate both in and out (AnimatePresence).

3D model: `src/components/ElbowArm3D.jsx` → `ArmModel` is a procedural placeholder. To use a GLB, replace its body with `useGLTF` and drive the forearm node's `rotation.z` from `live.current.angle` (degrees).
