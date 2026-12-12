# Case Management System

A web application for law firms to manage case records, hearing dates, documents, and team access.

## Live application

- **Frontend:** https://case-management-system-five.vercel.app/
- **Backend/API:** https://case-management-system-1iyu.onrender.com
- **Django admin:** https://case-management-system-1iyu.onrender.com/admin/

The backend root URL does not serve a homepage. API routes are under `/users/`, `/case/`, and `/administrator/account/`.

## Features

- Firm-scoped case management with case type, status, priority, client, court, FIR, filing, and hearing details.
- Case dashboard with status totals, today's hearings, search, sorting, and pagination.
- Role-aware access for firm admins, lawyers, junior lawyers, staff, accountants, and Django superusers. Non-admin team members see cases assigned to them.
- Team account creation and staff password resets for firm admins.
- Case summaries and PDF document uploads/downloads.
- Firm logos and case documents configured for Cloudflare R2 object storage through Django's S3-compatible storage backend.
- Cookie-based JWT login and refresh, CSRF protection, and responsive React layouts.
- Django admin for platform administration and firm setup.

## Technology

- **Frontend:** React, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS
- **Backend:** Python, Django, Django REST Framework, Simple JWT
- **Database:** PostgreSQL
- **Object storage:** Cloudflare R2 via `django-storages` and `boto3`
- **Deployment:** Vercel (frontend), Render (backend and PostgreSQL)

## Run locally

### Backend

1. Start a local PostgreSQL server and create a database for the app.
2. Copy the example environment file and edit the database values:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

3. Install Python dependencies and start Django from the `backend` directory:

   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py runserver
   ```

The API will be available at `http://localhost:8000`. The default frontend API URL is configured for local development. Set the R2 variables in `backend/.env` to use R2 for file uploads.

### Frontend

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Vite will print the local frontend URL, usually `http://localhost:5173`.

## Environment configuration

Keep real credentials in local `.env` files or the hosting provider's environment settings. Never commit secrets.

### Backend

- `DATABASE_URL` - optional PostgreSQL URL; when set, it takes precedence over `DB_ENGINE`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`.
- `SECRET_KEY` - production Django secret key.
- `DEBUG` - set to `False` in production.
- `ALLOWED_HOSTS` - optional comma-separated additional hostnames; Render's service hostname is added automatically.
- `FRONTEND_ORIGIN` - frontend origin used for CORS and CSRF. Defaults to the Vercel frontend above.
- `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, and `R2_ENDPOINT_URL` - Cloudflare R2 credentials and bucket endpoint.

For local development, the `DB_*` variables in `backend/.env.example` connect to PostgreSQL on `localhost`. For Render, set `DATABASE_URL` to the database's **Internal Database URL** in the backend service's environment.

### Frontend

- `VITE_API_URL` - backend base URL. Production is set in `frontend/.env.production`.

## Deploy

### Render backend

- **Root directory:** `backend`
- **Build command:** `bash build.sh`
- **Start command:** `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
- Set `DATABASE_URL`, `SECRET_KEY`, `DEBUG=False`, and the R2 variables in the Render service environment.
- `build.sh` installs dependencies, collects Django static files, and applies database migrations.

### Vercel frontend

- **Root directory:** `frontend`
- **Build command:** `npm ci && npm run build`
- **Output directory:** `dist`
- `frontend/vercel.json` rewrites SPA routes to `index.html`.

If the frontend domain changes, update `FRONTEND_ORIGIN` in the backend environment and redeploy the backend.

## API overview

| Prefix | Purpose |
| --- | --- |
| `/users/` | CSRF token, login, profile, logout, token refresh, and firm team endpoints |
| `/case/` | Cases, case documents, hearing summaries, today's hearings, and case totals |
| `/administrator/account/firms/` | Firm management for Django superusers |
| `/admin/` | Django administration site |

## Tests and checks

From `backend/`:

```powershell
python manage.py check
python manage.py test
```

From `frontend/`:

```powershell
npm run build
npm run lint
```

## Demo access

Demo usernames and passwords are not stored in this repository. Share test credentials privately and use a dedicated account with non-sensitive sample data.
