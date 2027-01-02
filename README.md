# Venu

A website that puts everything a concert-goer needs in one place: find concerts, open an event to get directions, likely setlists, and a community board, and connect with other fans. Users can make an account, follow artists, subscribe to event boards, and search for other people.

## Tech stack

| Piece | Choice |
|---|---|
| Frontend | React 19 (Vite) with React Router |
| Backend | Python Flask (JSON API) |
| Database | PostgreSQL (SQLAlchemy ORM) |
| Migrations | Flask-Migrate (Alembic) |
| Auth | Flask signed-cookie sessions + Werkzeug password hashing |
| External APIs | Ticketmaster Discovery, setlist.fm, Google Maps Embed |

## Features

- **Accounts** — sign up, log in, log out. Passwords are hashed; login state is kept in a signed session cookie so a refresh stays logged in.
- **Concert search** — search by artist, city, or both, with an optional start/end date range (Ticketmaster).
- **Event details** — each event has tabs for:
  - **Getting there** — an embedded Google Map with directions from a start location you enter.
  - **See artist's recent setlists** — recent setlists from setlist.fm.
  - **Event board** — post comments and one-level replies, saved to the database, with timestamps and author links.
  - A **Subscribe** button so the event shows up on your profile.
- **Artist discovery** — search artists, view a profile with their upcoming shows, and follow/unfollow.
- **Your profile** — edit display name, home city, bio, favorite genres, and upload a profile picture; see your subscribed events and followed artists.
- **Find friends** — search other users by display name and open their public profile (their subscribed events and followed artists). You can't find yourself in the results.

## Project layout

```
Launchpad-Project/
  backend/     Flask API (routes, services, models, migrations, tests)
  frontend/    React app (pages, components)
  SCOPE.md     One-page scope
```

## One-time setup

Install **Python 3.11+**, **Node.js (LTS)**, **PostgreSQL**, and **Git**.

### Database

Create a local PostgreSQL database:

```
createdb venu
```

### Backend

```
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Open `backend/.env` and fill in:

```
TICKETMASTER_API_KEY=your-key
SETLISTFM_API_KEY=your-key
SECRET_KEY=a-long-random-string          # signs the session cookie
DATABASE_URL=postgresql+psycopg://YOUR_USER@localhost:5432/venu
```

Then create the tables by running the migrations:

```
flask --app index db upgrade
```

### Frontend

```
cd frontend
npm install
```

Create `frontend/.env` with your Google Maps Embed key (must use the `VITE_` prefix so Vite exposes it to the browser):

```
VITE_GOOGLEMAPS_API_KEY=your-key
```

## Running the app

Use two terminals.

**Terminal 1 (backend):**
```
cd backend
source .venv/bin/activate
python index.py
```
Check it at http://localhost:5001/api/hello

**Terminal 2 (frontend):**
```
cd frontend
npm run dev
```
Open http://localhost:5173. Log in with the demo account or create one.

### Demo account

A seeded demo login is available: `demo@venu.com` / `demo123`. To (re)create it:

```
cd backend
.venv/bin/python seed_demo_user.py
```

## Running tests

```
cd backend
source .venv/bin/activate
pytest
```

The backend suite fakes the external APIs and uses a throwaway in-memory database, so tests run without the network or Postgres.

## API endpoints

All endpoints are under `/api`.

| Endpoint | What it does |
|---|---|
| `GET /hello` | Health check |
| `POST /signup` | Create an account (starts a session) |
| `POST /login` | Log in (starts a session) |
| `POST /logout` | Clear the session |
| `GET /me` | The logged-in user, or null |
| `GET /users?q=&exclude=` | Search users by display name |
| `GET /users/<id>` | A user's public profile |
| `PATCH /users/<id>` | Update profile (name, bio, genres, home city, avatar) |
| `GET /events?city=&q=&start_date=&end_date=` | Search concerts (Ticketmaster) |
| `GET /events/<id>` | One event's full details |
| `GET /setlists?artist=` | Recent setlists (setlist.fm) |
| `GET /artists?q=` | Search artists (Ticketmaster) |
| `GET /events/<id>/posts` | Event board posts (with replies) |
| `POST /events/<id>/posts` | Create a post or reply |
| `GET`/`POST /users/<id>/subscriptions` | List or add event subscriptions |
| `GET`/`DELETE /users/<id>/subscriptions/<eventId>` | Subscription status / remove |
| `GET`/`POST /users/<id>/follows` | List or add artist follows |
| `GET`/`DELETE /users/<id>/follows/<artistId>` | Follow status / remove |

## How the code is organized

Every feature flows through the same layers.

**Backend (`backend/app/`)**
1. **Service** in `services/`: the logic — talks to an outside API or the database and returns clean dictionaries (e.g. `services/ticketmaster.py`, `services/accounts.py`).
2. **Route** in `routes/`: a thin function that reads the request, calls the service, and returns JSON (e.g. `routes/events.py`).
3. **Register** the blueprint in `app/__init__.py`.
4. **Model** in `models/tables.py` if the feature stores data; change the schema with a migration (`flask --app index db migrate -m "..."` then `db upgrade`).
5. **Test** in `backend/tests/`, with outside APIs faked.

**Frontend (`frontend/src/`)**
1. **API function** in `api.js`: one function per backend endpoint. Every call goes through here.
2. **Page or component** in `pages/`/`components/`: calls the API function and handles loading, error, and empty states.
3. **Route** it in `App.jsx` (protected routes require a logged-in user).

## Deployment

The app is deployed as three free services: the React frontend on **Vercel**,
the Flask backend on **Render**, and the PostgreSQL database on **Neon**.

Environment variables for production are set in the Render and Vercel
dashboards, not in local `.env` files.

### 1. Database — Neon

1. Create a project at [neon.tech](https://neon.tech) and copy the connection string.
2. Change the prefix from `postgresql://` to `postgresql+psycopg://` (keep the
   trailing `?sslmode=require`). This is your `DATABASE_URL`.

### 2. Backend — Render

1. Push the repo to GitHub.
2. On [render.com](https://render.com): New → Web Service → connect the repo.
3. Settings: **Root Directory** `backend`, **Build Command**
   `pip install -r requirements.txt`, **Start Command** `gunicorn index:app`.
   (A `render.yaml` in the repo root captures these.)
4. Set environment variables:
   - `DATABASE_URL` — the Neon string (with `postgresql+psycopg://`)
   - `SECRET_KEY` — a long random string
   - `TICKETMASTER_API_KEY`, `SETLISTFM_API_KEY`
   - `FLASK_ENV` = `production`
   - `FRONTEND_ORIGIN` — set after step 3 (your Vercel URL)
5. Deploy, then create the tables by running the migrations against Neon once:
   ```
   cd backend
   DATABASE_URL="postgresql+psycopg://...neon..." .venv/bin/python -m flask --app index db upgrade
   ```
   (Optionally seed the demo user the same way with `seed_demo_user.py`.)
6. Confirm `https://your-backend.onrender.com/api/hello` responds.

### 3. Frontend — Vercel

1. On [vercel.com](https://vercel.com): New Project → import the repo.
2. Set **Root Directory** to `frontend` (framework preset: Vite).
3. Set environment variables:
   - `VITE_API_URL` — your Render backend URL (no trailing slash)
   - `VITE_GOOGLEMAPS_API_KEY` — your Google Maps Embed key
4. Deploy and note the frontend URL.

### 4. Connect them

1. On Render, set `FRONTEND_ORIGIN` to the Vercel URL and redeploy (this lets
   the backend accept the frontend's cross-site requests and session cookie).
2. In Google Cloud Console, add the Vercel domain to the Maps key's referrer
   restrictions (e.g. `https://your-app.vercel.app/*`).

### Notes on the free tier

- Render's free backend sleeps after ~15 minutes of inactivity; the first
  request after that takes ~30–60s to wake.
- Migrations do not run automatically on deploy — run `flask db upgrade`
  manually (step 2.5) after any model change.
- The two variables that cause most issues are `VITE_API_URL` (frontend →
  backend) and `FRONTEND_ORIGIN` (backend CORS → frontend). If login succeeds
  but the app stays logged out, `FRONTEND_ORIGIN` usually doesn't match the
  real Vercel domain.

## Notes

- The backend entry point is `index.py`; Flask CLI commands use `--app index`.
- Port 5001 is used because macOS AirPlay occupies port 5000.
- In development the frontend reaches the backend through a Vite proxy (`/api` → `http://localhost:5001`).

## Working together

- Branch off `main` for each feature (for example `feature/event-board`).
- Open a pull request and request a review before merging.
- Keep secrets in `.env` only; never commit them.
