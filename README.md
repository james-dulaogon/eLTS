# eLTS
The eLegislative Tracking System (eLTS) to digitize and automate document workflows for local legislative offices. The system transitions static record-keeping into a high-performance tracking matrix by mapping the complete journey of measures—from raw intake documents and committee hearings to finalized ordinances and resolutions.

## Project structure

- `backend/` contains the Express API, PostgreSQL pool configuration, and server code.
- `frontend/` contains the React, TypeScript, Vite, and Tailwind application.
- `docker-compose.yml` runs PostgreSQL, the API, and the frontend together.

## Run locally

Copy `.env.example` to `.env` and set the database credentials and a strong `JWT_SECRET`. Install dependencies in `backend/` and `frontend/` with `npm install`, then start each app in its own terminal using `npm run dev`. The frontend runs on Vite's default port and proxies `/api` and `/uploads` to the backend on port 5002.

## Run with Docker Compose

Before starting Compose:

1. Copy `.env.example` to `.env` and set non-empty, unique values for `POSTGRES_PASSWORD` and `JWT_SECRET`. Do not commit `.env`.
2. On Synology, create `/volume1/docker/elts/pgdata` and `/volume1/docker/elts/uploads`, and grant the containers permission to write to them. Compose will fail if either directory is missing.

Run `docker compose up --build -d` from the repository root. The frontend is available at `http://<NAS-LAN-IP>:3001` by default; override `FRONTEND_PORT` in `.env` to change the host port. The frontend proxies API and uploaded-file requests to the backend on the private Compose network, so no NAS IP needs to be embedded in the frontend build. PostgreSQL and the backend ports are bound to loopback only.
