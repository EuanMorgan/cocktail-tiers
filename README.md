# The House Bar

A warm, mobile-first tier list for a household Bartesian. Everyone picks their name, ranks the pods, leaves a tasting note, and sees what the house wants to buy again — or leave on the shelf.

The UK catalogue of 22 flavours is seeded on first boot. Tap S, A, B, C or D on an unranked cocktail to rank it in one go, or drag it into a tier. On a phone, hold a cocktail to pick it up and drop it on the tier bar along the bottom of the screen. Rankings, notes, house members, and any flavours you add later are stored in SQLite and sync live between open phones.

## Local development

Requires Node.js 22.13 or newer (the server uses the built-in `node:sqlite`).

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The dev server proxies the API to port `3001`, and data is written to `./data`.

```bash
npm test
npm run typecheck
npm run build
DATA_DIR=./data PORT=3000 npm start
```

`GET /health` returns `200` with the body `OK`.

## Coolify

Build with the included Dockerfile. It produces a single container that serves the app and the API.

- **Port:** `3000` (honours `PORT`)
- **Health check:** `GET /health`
- **Persistent volume:** mount it at `/app/data`

SQLite lives at `/app/data/house.db`. The directory is created on startup if it is missing. The volume needs to cover the whole data directory so the database and its WAL files stay together.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `DATA_DIR` | `/app/data` | Folder for the SQLite database |

No other configuration is required. There are no passwords: anyone who can open the URL can join the house and rank as any member. Keep the app on a private network, or behind whatever access control you already use in Coolify.

```bash
docker build -t house-bar .
docker run --rm -p 3000:3000 -v house-bar-data:/app/data house-bar
curl -f http://127.0.0.1:3000/health
```

Live updates use Server-Sent Events at `/api/events`, with a normal REST API under `/api`. Phones reconnect on their own and refresh if they missed an event.
