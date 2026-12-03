# eLTS

The eLegislative Tracking System (eLTS) digitizes document workflows for local legislative offices, tracking measures from intake through committee hearings and final enactment.

## Project structure

- `backend/` contains the Express API and PostgreSQL configuration.
- `frontend/` contains the React, TypeScript, Vite, and Tailwind application.
- `docker-compose.yml` runs PostgreSQL, the API, and the production frontend.

## Run locally

Copy `.env.example` to `.env`, set the database credentials and a strong `JWT_SECRET`, and install dependencies in `backend/` and `frontend/` with `npm install`. Start the backend and frontend in separate terminals with `npm run dev`. The frontend runs at `http://localhost:5173` and proxies `/api` and `/uploads` to the backend at `http://localhost:5002`.

## Deploy on Synology with Docker Compose

This deployment publishes only the frontend. It uses host port `3001` by default, while the API (`5002`) and PostgreSQL (`5432`) remain private to the Compose network. This avoids the existing NAS services on ports `8080`, `5000`, and `5432`. Change `FRONTEND_PORT` in `.env` if port `3001` is already in use.

1. If the project does not already have a `.env` file, copy `.env.example` to `.env`. Otherwise, keep the existing file and update the required values without overwriting its credentials.
2. Set unique, strong values for `JWT_SECRET` and `POSTGRES_PASSWORD`. Use the same database password for `DB_PASSWORD`. Never commit or share `.env`.
3. Set `ELTS_DATA_DIR` to a directory on a Synology shared volume (the example uses `/volume1/docker/elts`). Create the directory and its `pgdata` and `uploads` subdirectories in DSM File Station, and grant the Docker/Container Manager service permission to read and write them.
4. In the project directory, run:

   ```sh
   docker compose up --build -d
   ```

5. Open `http://<NAS-LAN-IP>:3001`.

The Nginx frontend serves the application and proxies API and uploaded-file requests to the backend on the private Compose network. PostgreSQL data and uploads persist under `ELTS_DATA_DIR`. Do not publish the database or backend ports to the NAS host. For internet access, configure DSM Reverse Proxy with HTTPS rather than exposing the database or API directly.
