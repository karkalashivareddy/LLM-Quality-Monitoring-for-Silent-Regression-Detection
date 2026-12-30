# LLMQ frontend

React, TypeScript and Vite implement the Radar Atlas interface. Protected routes use the local Spring Boot API and refresh-cookie session recovery. The landing page contains a labelled illustrative statistical example.

From this directory, run `npm ci`, then `npm run dev` for local Vite development. Set `VITE_DEV_API_TARGET` if the backend is not at `http://127.0.0.1:8080`. Run `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build` before release. The fixture-backed browser matrix is `npm run test:e2e:functional`; the visual suite has separate reviewed baselines.

`public/local-demo.json` contains disposable local credentials when the optional local review utility provisions them. It is Git ignored, and the production build rejects the file. Never include it in a distributed frontend image.
