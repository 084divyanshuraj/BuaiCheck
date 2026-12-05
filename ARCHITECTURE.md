# Architecture

## Stack
Vite + Preact + TypeScript, vite-plugin-pwa, idb, a small QR library, Node + Express, @google/genai (server only), one Cloud Run service, Vitest.

## Flow map
```mermaid
flowchart TD
  A[Field details] --> B[Seed test steps]
  B --> C{Count by}
  C -- Hand --> F[assess]
  C -- Photo --> D{Online?}
  D -- No --> Q[Queue in IndexedDB]
  Q -- reconnect or retry --> G
  D -- Yes --> G[POST /api/count to Gemini]
  G --> M[Markers: user corrects]
  M --> F
  A --> F
  F --> H[Sowing Card]
  H --> S[SMS or share]
  H --> P[Seed Passport QR]
```

## Folders
src/ (screens, components, lib: assess, queue, image, passport), server/, tests/

## API
POST /api/count
Request: { imageBase64 }
Response: { isSeedPhoto, points: [{x, y, sprouted}], confidence }
x and y are from 0 to 1. The app computes the counts from the points.

GET /api/health

## Server guards
JPEG only, 2 MB limit, validate input and Gemini output, rate limit, timeout with friendly error, no photo storage or logs.
Env: GEMINI_API_KEY, GEMINI_MODEL, PORT
