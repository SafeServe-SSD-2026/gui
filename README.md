# SafeServe GUI

Web interface for SafeServe, the restaurant management system. Built with SvelteKit and TypeScript, it uses the API of [django-backend](https://github.com/SafeServe-SSD-2026/django-backend).

## Prerequisites

- Node.js `22.17` or later (check with `node --version`)
- Python `^3.14` and [Poetry](https://python-poetry.org/), to run the backend

If you use [nvm](https://github.com/nvm-sh/nvm), you can get the right Node version with:

```bash
nvm install 22
nvm use 22
```

## First-time setup

### 1. Set up the backend

```bash
git clone https://github.com/SafeServe-SSD-2026/django-backend.git
cd django-backend
poetry install
poetry run python manage.py migrate
poetry run python manage.py createsuperuser
```

### 2. Create the groups and a user

The GUI only works for users in the `managers` or `waiters` group. Being a superuser is not enough.

1. Start the backend:

   ```bash
   poetry run python manage.py runserver
   ```

2. Open <http://127.0.0.1:8000/admin-k9Xm4pR2/> and log in with the superuser.
3. Under **Groups**, create `managers` and `waiters` (exact names, lowercase).
4. Under **Users**, create a user or open an existing one, and add it to one of the two groups.

### 3. Install the GUI

In another terminal, outside the `django-backend` folder:

```bash
git clone https://github.com/SafeServe-SSD-2026/gui.git
cd gui
npm install
```

## Running the app

The backend and the GUI must run at the same time, in two terminals.

**Terminal 1, in `django-backend`:**

```bash
poetry run python manage.py runserver
```

**Terminal 2, in `gui`:**

```bash
npm run dev
```

Then open <http://localhost:5173> and log in with a user from one of the two groups.

The GUI expects the backend at `http://127.0.0.1:8000`. To use a different address, change `BACKEND_URL` in `src/lib/api/client.server.ts`.

## What each role can do

| | Managers | Waiters |
|---|---|---|
| Dishes and tables | view, create, edit, delete | view |
| Orders | view, create, edit, delete | view, create, edit |
| Order items | view, add, edit, remove | view, add, edit, remove |

The backend enforces these permissions. The GUI only hides the actions a user cannot perform.

## Other commands

| Command | What it does |
|---|---|
| `npm run check` | Generates the SvelteKit types and checks the code for type errors |
| `npm run build` | Creates the production build |
| `npm run preview` | Serves the production build locally (run `npm run build` first) |

## Troubleshooting

| Problem | Solution |
|---|---|
| `npm install` fails with `EBADENGINE` | Your Node version is too old: switch to 22.17 or later |
| "The backend is not responding. Is it running?" | Start the backend and check that it is on port 8000 |
| "You do not have permission, or your session has expired." | Check that the user is in `managers` or `waiters`, then log out and log in again |
| The editor cannot find `./$types` or `$app/tsconfig` | Run `npm run check` to generate them |
