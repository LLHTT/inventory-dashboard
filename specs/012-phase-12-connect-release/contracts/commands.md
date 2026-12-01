# Contracts: Phase 12

| Command | Does |
|---|---|
| `docker compose up` | Builds and starts `db`, `api`, `web`; the app is at `http://127.0.0.1:8080` (`WEB_PORT`) |
| `pnpm dev` | The app on the local API: `API_PORT`, else `PORT`, from the shell or `.env`; 3000 |
| `pnpm check:build` | C-57: a production build without mock code or worker file |
| `pnpm test:smoke` | J1 and J2 against its own containers and database, removed afterwards (needs Docker) |
| `pnpm --filter api seed --if-empty` | Loads an empty database; leaves a loaded one |
