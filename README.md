# Concert Companion

A website that puts everything a concert-goer needs in one place: venue guidelines, public transportation info, and setlists. It also helps fans connect by alerting them when followed artists come to their city and giving people going to the same show a place to coordinate plans.

## Tech stack

| Piece | Choice |
|---|---|
| Frontend | React (Vite) |
| Backend | Python Flask (JSON API) |
| Database | SQLite first, PostgreSQL when deployed (added in week 6) |
| External APIs | Ticketmaster Discovery, setlist.fm, Google Maps links |

## Project layout

```
concert-app/
  backend/     Flask API (routes, services, models, tests)
  frontend/    React app
  SCOPE.md     One-page scope we fill in together
```

## One-time setup

1. Install **Python 3.11+**, **Node.js (LTS)**, **Git**, and an editor (PyCharm or VS Code).
2. Clone this repo and open the folder in your editor.

### Backend

```
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Open `backend/.env` and paste in your own API keys. Never commit this file.

### Frontend

```
cd frontend
npm install
```

## Running the app

Use two terminals.

**Terminal 1 (backend):**
```
cd backend
source .venv/bin/activate
python run.py
```
Check it at http://localhost:5001/api/hello

**Terminal 2 (frontend):**
```
cd frontend
npm run dev
```
Open http://localhost:5173. You should see a green message that says the backend is running.

## Running tests

```
cd backend
source .venv/bin/activate
pytest
```

## Working together

- Branch off `main` for each feature (for example `feature/events-route`).
- Open a pull request and request a review before merging.
- Keep API keys in `.env` only.

## Troubleshooting

- **Page says it could not reach the backend:** make sure Terminal 1 is running Flask on port 5001.
- **Port 5000 conflicts on Mac:** that is AirPlay, which is why this project uses 5001.
- **`command not found: python3` or `npm`:** reinstall Python or Node, then reopen the terminal.
