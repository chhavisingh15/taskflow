# TaskFlow · Smart Task & Productivity Management System

A full-stack productivity dashboard built with React, FastAPI and PostgreSQL. Try the browser demo, then create a personal workspace to track real deadlines across sessions.

[Desktop dashboard](screenshots/dashboard.png) · [Mobile dark mode](screenshots/mobile-dark.png)

## Start on Windows

Use Python 3.13, Node 24, npm 11 and PostgreSQL 18. In this workspace the repository is inside the outer taskflow folder. From the directory containing this README run

```powershell
.\start.cmd
```

The launcher prepares dependencies on first use, builds React and serves the app at [127.0.0.1:8000](http://127.0.0.1:8000). Visit [signup](http://127.0.0.1:8000/signup) to create an account. The API docs are at [/docs](http://127.0.0.1:8000/docs). Check [/api/health](http://127.0.0.1:8000/api/health) for database connectivity.

- By default the launcher runs a separate PostgreSQL cluster on 127.0.0.1 port 55438. Data, database credentials and a generated signing key stay under `%LOCALAPPDATA%\TaskFlow`. Keep that directory private and back it up. Set `PG_BIN` to the PostgreSQL bin folder if installed outside the standard path.
- Ctrl+C stops FastAPI. Run `.venv\Scripts\python.exe backend\local.py --stop-db` to stop the dedicated database after stopping the app.
- For live React edits keep FastAPI running and run `cd frontend` then `npm.cmd run dev -- --host 127.0.0.1` in a second terminal. Vite proxies /api to port 8000. Use one hostname consistently. Cookies can span ports. Browser demo data and theme preferences are specific to each origin.
- For another PostgreSQL server supply `DATABASE_URL` in SQLAlchemy postgresql+psycopg format and a random `JWT_SECRET` through the environment or backend/.env. See [.env.example](.env.example). Keep secrets out of frontend variables.

## Features

- See total, completed, pending, and overdue tasks. Select a metric to inspect matching tasks.
- Compare two rolling seven-day periods. The completion ring shows the share of all current tasks that are complete.
- Create a task, edit its title or deadline, change priority and status, or confirm deletion. Select a task title to edit it.
- Search titles and descriptions with Ctrl+K and Enter. Combine task filters with priority or project.
- Review today's deadlines, recent activity, and a saved light or dark theme.

Pending includes all unfinished tasks. Overdue is the subset due before today in local time. Reopening a task removes its completion date. Deleting it removes its contribution to the charts. The activity feed retains the latest 50 events.

- Drag a task between board columns or use its status selector on mobile. Calendar dates show counts and open a list for that date.
- Edit your profile and weekly goal from the sidebar identity. Analytics shows rolling weekly comparisons, monthly completions, open priorities and upcoming deadlines.
- Try “Build portfolio tomorrow high priority” in Board → Quick add. Review the suggested fields before saving. The English parser supports today, tomorrow and ISO dates.
- A local multinomial naive Bayes classifier learns priority from labeled titles in the current workspace. Unknown words fall back to Medium. The checklist uses templates and retrieves a related completed task when possible. Late finish percentages use a smoothed historical rate with at least five comparable completions. These are exploratory estimates. No external AI service receives task text.

## Architecture and learning path

React Router renders the shared layout. Tailwind and CSS variables style the themes. Lucide provides icons. Recharts loads on demand with an SVG fallback. Follow a checkbox from [Tasks.jsx](frontend/src/pages/Tasks.jsx) through [useWorkspace.js](frontend/src/hooks/useWorkspace.js) and the [Axios client](frontend/src/services/api.js) to [FastAPI](backend/main.py) and [SQLAlchemy and Pydantic models](backend/models.py).

The demo uses browser storage and anyone with access to the browser profile can see it. Signup starts empty. Demo tasks are never copied into the account. Authenticated changes persist in PostgreSQL with an activity event in the same transaction. Task queries use the authenticated owner. Passwords use Argon2 and JWTs expire after eight hours in an HttpOnly cookie. Signing out revokes existing sessions on all devices.

| API | Purpose |
| --- | --- |
| POST /api/signup, /api/login, /api/logout | Start or end a session |
| GET /api/session | Current profile or null |
| GET, PUT /api/me | Read or edit profile |
| GET, POST /api/tasks | List or create tasks |
| GET, PUT, DELETE /api/tasks/{id} | Read, replace or delete an owned task |
| GET /api/activity | Latest 50 changes |

Writes require the X-TaskFlow header set to 1. Axios also supplies the browser timezone offset and account ID to detect account changes. API requests use same-origin cookies.

## Tests

From the repository root with the app running, use a second PowerShell terminal.

```powershell
.venv\Scripts\python.exe -m pytest backend -q
.venv\Scripts\ruff.exe check backend
cd frontend
npm.cmd test
npm.cmd run build
$env:TASKFLOW_API_TEST='1'
npm.cmd run test:e2e -- --workers=1
```

Backend tests use temporary SQLite databases. Playwright uses Edge on Windows or Chromium elsewhere. Install Chromium via `npx playwright install chromium` on Linux or macOS. The default preview uses port 4173. Set TASKFLOW_LOCAL to 1 to test the FastAPI-served build directly. The account test creates a random local test user and deletes its tasks. Run against a development database only. Without TASKFLOW_API_TEST the account test is skipped.

## Deployment

For a temporary Render demo, create a Blueprint from this repository using [render.yaml](render.yaml). It provisions a Docker web service and a separate Postgres database in Singapore. Review both free plans before deploying. [Free Render Postgres expires after 30 days](https://render.com/docs/free). Export any needed data before expiry. Use a persistent database for long-term hosting.

The [Dockerfile](Dockerfile) builds the UI and serves it alongside FastAPI. For local Docker Compose, place random hex values for POSTGRES_PASSWORD and JWT_SECRET in a private root .env file. Generate each independently with `python -c "import secrets; print(secrets.token_hex(48))"`. Run `docker compose up --build` and open 127.0.0.1 on port 8080. Compose uses its own volume and local HTTP.

For a public host, deploy the image behind HTTPS and inject DATABASE_URL for a dedicated database role, JWT_SECRET and COOKIE_SECURE=true through the host's secret settings. Keep the frontend and API on one origin. The app creates missing tables on startup. Before a public launch, add schema migrations for upgrades, rate limiting on authentication, backup and restore checks, account recovery and monitoring. The included GitHub Actions workflow runs checks after publication.

